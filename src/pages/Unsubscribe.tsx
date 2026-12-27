import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

type UnsubscribeResult = { email: string; unsubscribed: boolean };

async function callUnsubscribe(token: string, action: "lookup" | "unsubscribe"): Promise<UnsubscribeResult> {
  const { data, error } = await supabase.functions.invoke("email-unsubscribe", { body: { token, action } });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      throw new Error(body?.error || "Something went wrong");
    }
    throw new Error("Something went wrong");
  }
  return data as UnsubscribeResult;
}

const Unsubscribe = () => {
  useDocumentTitle("Unsubscribe");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [done, setDone] = useState(false);

  const lookup = useQuery({
    queryKey: ["email-unsubscribe", token],
    queryFn: () => callUnsubscribe(token, "lookup"),
    enabled: !!token,
    retry: false,
  });

  const unsubscribe = useMutation({
    mutationFn: () => callUnsubscribe(token, "unsubscribe"),
    onSuccess: () => setDone(true),
  });

  const invalid = !token || lookup.isError;
  const alreadyDone = done || lookup.data?.unsubscribed;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="bg-background border border-border rounded-md p-8 md:p-12 space-y-6 w-full max-w-[26rem] text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Sleeves</h1>

        {invalid ? (
          <p className="text-sm text-muted-foreground">This unsubscribe link is not valid.</p>
        ) : lookup.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : alreadyDone ? (
          <p className="text-sm text-muted-foreground">
            {lookup.data?.email} is unsubscribed from Sleeves announcements. You'll still get account emails like password
            resets.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Stop sending Sleeves announcements to {lookup.data?.email}? You'll still get account emails like password
              resets.
            </p>
            {unsubscribe.isError && (
              <p className="text-sm text-destructive">{(unsubscribe.error as Error).message}</p>
            )}
            <Button
              className="w-full rounded-full h-10"
              disabled={unsubscribe.isPending}
              onClick={() => unsubscribe.mutate()}
            >
              {unsubscribe.isPending ? "Unsubscribing…" : "Unsubscribe"}
            </Button>
          </>
        )}

        <Link to="/" className="block text-sm text-muted-foreground hover:text-foreground">
          Back to Sleeves
        </Link>
      </div>
    </div>
  );
};

export default Unsubscribe;
