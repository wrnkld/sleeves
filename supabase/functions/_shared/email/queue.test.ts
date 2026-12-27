import { assertEquals, assert } from "jsr:@std/assert@1";
import { processQueue, enqueueEmail } from "./queue.ts";

function fakeAdmin(options: { template?: string; category?: string; reason?: string; ageMinutes?: number } = {}) {
  const job: Record<string, any> = {
    id: "00000000-0000-4000-8000-000000000001", template: options.template ?? "welcome",
    category: options.category ?? "transactional", props: { username: "qa" }, to_email: "delivered@resend.dev",
    attempts: 0, status: "pending", created_at: new Date(Date.now()-(options.ageMinutes ?? 0)*60000).toISOString(),
  };
  const settings = { send_delay_ms: 0, max_attempts: 5, transactional_ttl_minutes: 60, broadcast_ttl_minutes: 1380, paused_until: null as string|null };
  const events: any[] = []; const queued: any[] = [];
  let claimed = false; let leased = false;
  const admin = {
    from(table: string) {
      let patch: any = null; let inserting = false;
      const query: any = {
        select() { return query; }, eq() { return query; },
        update(value: any) { patch = value; return query; },
        insert(value: any) { patch=value; inserting=true; return query; },
        upsert(value: any) { patch=value; inserting=true; return query; },
        single() { return query; }, maybeSingle() { return query; },
        then(resolve: any, reject: any) {
          let data: any = null;
          if (table === "email_settings") { if (patch) Object.assign(settings,patch); data=settings; }
          if (table === "email_suppressions") data=options.reason ? {reason:options.reason}:null;
          if (table === "email_broadcasts") data={subject:"News",html:"<p>News</p>"};
          if (table === "email_unsubscribe_links") data={token:"a".repeat(64)};
          if (table === "email_events" && inserting) events.push(patch);
          if (table === "email_queue" && !inserting && patch) Object.assign(job,patch);
          if (table === "email_queue" && inserting) {
            if (!queued.some(q=>q.idempotency_key===patch.idempotency_key)) { queued.push(patch); data=[{id:job.id}]; } else data=[];
          }
          return Promise.resolve({data,error:null}).then(resolve,reject);
        },
      }; return query;
    },
    async rpc(name: string, args: any = {}) {
      if (name === "enqueue_email_job") {
        if (queued.some(q=>q.idempotency_key===args.p_key)) return {data:null,error:null};
        queued.push({idempotency_key:args.p_key}); events.push({event:"queued"});
        return {data:job.id,error:null};
      }
      if (name === "email_acquire_lease") { const acquired=!leased; leased=true; return {data:acquired,error:null}; }
      if (name === "email_release_lease") { leased=false; claimed=false; return {data:null,error:null}; }
      if (name === "email_transition") { Object.assign(job,args.p_patch); events.push({event:args.p_event,detail:args.p_detail}); return {data:null,error:null}; }
      if (name === "email_queue_sleep") return {data:!["pending","sending"].includes(job.status),error:null};
      if (name === "claim_email_jobs") {
        if (claimed || job.status !== "pending") return {data:[],error:null};
        claimed=true; job.attempts++; job.status="sending"; return {data:[{...job}],error:null};
      }
      throw new Error("Unexpected RPC: "+name);
    },
  };
  return {admin:admin as any,job,settings,events,queued};
}

async function withTransport(response: () => Response | Promise<Response>, run: () => Promise<void>) {
  const original = globalThis.fetch;
  const oldKey = Deno.env.get("RESEND_API_KEY");
  Deno.env.set("RESEND_API_KEY", "local-test-only-not-a-real-key");
  const calls: {key:string|null;body:string}[]=[];
  globalThis.fetch = (_url, init) => {calls.push({key:new Headers(init?.headers).get("Idempotency-Key"),body:String(init?.body)}); return Promise.resolve(response());};
  try { await run(); } finally {
    globalThis.fetch=original;
    if(oldKey) Deno.env.set("RESEND_API_KEY",oldKey); else Deno.env.delete("RESEND_API_KEY");
  }
  return calls;
}

Deno.test("queue sends all supported templates and records provider acceptance", async () => {
  for(const template of ["welcome","onboarding","password-reset","custom","broadcast"]) {
    const f=fakeAdmin({template,category:template==="broadcast"?"broadcast":"transactional"});
    f.job.props={username:"qa",resetLink:"https://sleeves.app/reset-password?token=test",subject:"Test",html:"<p>Test</p>",broadcastId:"test"};
    const calls=await withTransport(()=>Response.json({id:"provider-test"}),async()=>{
      const result=await processQueue(f.admin);
      assertEquals(result.sent,1); assertEquals(result.drained,true);
      assertEquals(f.job.status,"sent"); assertEquals(f.job.resend_id,"provider-test");
      assertEquals(f.events.some(e=>e.event==="sent"),true);
    });
    assertEquals(calls.length,1); assertEquals(JSON.parse(calls[0].body).from,"Sleeves <noreply@sleeves.app>");
  }
});

Deno.test("worker retries server failures five times, then dead-letters; retry payload and provider key stay identical", async()=>{
  const f=fakeAdmin();
  const calls=await withTransport(()=>Response.json({name:"server_error",message:"Test failure"},{status:503}),async()=>{
    for(let i=1;i<=5;i++) {
      const result=await processQueue(f.admin);
      assertEquals(f.job.attempts,i);
      assertEquals(f.job.status,i===5?"dead":"pending");
      assertEquals(i===5?result.dead:result.retry,1);
      f.job.props.username="changed-between-attempts";
    }
  });
  assertEquals(new Set(calls.map(c=>c.key)).size,1);
  assertEquals(new Set(calls.map(c=>c.body)).size,1);
  assertEquals(f.events.filter(e=>e.event==="retry").length,4);
});

Deno.test("rate limit pauses the sender and refunds the attempt",async()=>{
  const f=fakeAdmin();
  await withTransport(()=>Response.json({name:"rate_limit_exceeded"},{status:429,headers:{"Retry-After":"7"}}),async()=>{
    const r=await processQueue(f.admin);
    assertEquals(r.rate_limited,1); assertEquals(f.job.attempts,0); assertEquals(f.job.status,"pending");
    assert(new Date(f.settings.paused_until!).getTime()>Date.now());
    const paused=await processQueue(f.admin); assertEquals(paused.paused,true);
  });
});

Deno.test("suppressed or expired jobs never contact Resend",async()=>{
  const calls=await withTransport(()=>{throw new Error("must not send");},async()=>{
    const bounce=fakeAdmin({reason:"bounce"}); assertEquals((await processQueue(bounce.admin)).suppressed,1);
    const unsub=fakeAdmin({reason:"unsubscribe",category:"broadcast",template:"broadcast"}); assertEquals((await processQueue(unsub.admin)).suppressed,1);
    const expired=fakeAdmin({ageMinutes:61}); assertEquals((await processQueue(expired.admin)).dead,1);
  }); assertEquals(calls.length,0);
});

Deno.test("enqueueing a duplicate inserts only one job and one queued log",async()=>{
  const f=fakeAdmin(); const input={idempotencyKey:"welcome:test",template:"welcome",to:"delivered@resend.dev"};
  assertEquals((await enqueueEmail(f.admin,input)).queued,true);
  assertEquals((await enqueueEmail(f.admin,input)).queued,false);
  assertEquals(f.queued.length,1); assertEquals(f.events.filter(e=>e.event==="queued").length,1);
});
