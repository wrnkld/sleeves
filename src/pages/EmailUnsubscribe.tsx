import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

type TokenState = "valid" | "used" | "invalid";

async function checkToken(token: string): Promise<TokenState> {
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
    { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } },
  );
  if (response.status === 404 || response.status === 400) return "invalid";
  if (!response.ok) throw new Error("Something went wrong");
  const body = await response.json();
  if (body.valid) return "valid";
  return body.reason === "already_unsubscribed" ? "used" : "invalid";
}

async function unsubscribeToken(token: string) {
  const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
  if (error) throw new Error("Something went wrong");
  if (!data?.success && data?.reason !== "already_unsubscribed") throw new Error("Something went wrong");
}

/** Unsubscribe page for Sleeves' account emails (welcome, tips). Announcements use /unsubscribe. */
const EmailUnsubscribe = () => {
  useDocumentTitle("Unsubscribe");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const lookup = useQuery({
    queryKey: ["handle-email-unsubscribe", token],
    queryFn: () => checkToken(token),
    enabled: !!token,
    retry: false,
  });

  const unsubscribe = useMutation({ mutationFn: () => unsubscribeToken(token) });

  const done = unsubscribe.isSuccess || lookup.data === "used";
  const invalid = !token || lookup.data === "invalid";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="bg-background border border-border rounded-md p-8 md:p-12 space-y-6 w-full max-w-[26rem] text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Sleeves</h1>

        {invalid ? (
          <p className="text-sm text-muted-foreground">This unsubscribe link is not valid.</p>
        ) : lookup.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : lookup.isError ? (
          <p className="text-sm text-destructive">Something went wrong. Please try again.</p>
        ) : done ? (
          <p className="text-sm text-muted-foreground">
            You're unsubscribed from Sleeves emails. You'll still get account emails like password resets.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Stop receiving emails from Sleeves? You'll still get account emails like password resets.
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

export default EmailUnsubscribe;
