import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { adminClient, json, kickWorker, sha256Hex } from "../_shared/email/queue.ts";
import { getCaller } from "../_shared/email/auth.ts";

const BodySchema = z.object({
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).max(200_000),
  userIds: z.array(z.string().uuid()).max(5000).optional(),
  // Pass a new id to deliberately re-send identical content.
  broadcastId: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = adminClient();
    const caller = await getCaller(req, admin);
    if (!caller) return json({ error: "Unauthorized" }, 401, corsHeaders);
    if (!caller.isAdmin) return json({ error: "Forbidden: Admin access required" }, 403, corsHeaders);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400, corsHeaders);
    const { subject, html, userIds } = parsed.data;

    // Identical content gets the same id, so a double click or a re-run cannot email anyone twice.
    const broadcastId = parsed.data.broadcastId ?? (await sha256Hex(`${subject}\n${html}`)).slice(0, 32);

    const { error: saveError } = await admin
      .from("email_broadcasts")
      .upsert({ id: broadcastId, subject, html, created_by: caller.id }, { onConflict: "id", ignoreDuplicates: true });
    if (saveError) throw new Error(`Failed to save broadcast: ${saveError.message}`);

    const { data, error } = await admin.rpc("enqueue_broadcast", {
      p_broadcast_id: broadcastId,
      p_user_ids: userIds && userIds.length > 0 ? userIds : null,
    });
    if (error) throw new Error(`Failed to queue broadcast: ${error.message}`);
    const counts = (data?.[0] ?? { recipients: 0, queued: 0, suppressed: 0 }) as {
      recipients: number;
      queued: number;
      suppressed: number;
    };

    console.log(`Admin ${caller.id} queued broadcast ${broadcastId}: ${JSON.stringify(counts)}`);
    if (counts.queued > 0) kickWorker(admin);

    return json({
      broadcastId,
      totalUsers: counts.recipients,
      queued: counts.queued,
      suppressed: counts.suppressed,
      alreadyQueued: Math.max(counts.recipients - counts.queued - counts.suppressed, 0),
    }, 200, corsHeaders);
  } catch (error) {
    console.error("Error in broadcast-email function:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
