import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Disc3, Check, CircleAlert } from "lucide-react";
import { toast } from "sonner";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    
    if (!token) {
      setError("Invalid verification link");
      setLoading(false);
      return;
    }

    const verifyEmail = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("verify-email", {
          body: { token },
        });

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        setVerified(true);
        toast.success("Email verified");
      } catch (err: any) {
        setError(err.message || "Verification failed");
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-background flex items-center justify-center">
        <Disc3 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-background flex items-center justify-center">
      <div className="bg-background border border-border rounded-md p-8 md:p-12 space-y-6 w-full max-w-[26rem] mx-4 text-center">
        {verified ? (
          <>
            <Check className="w-12 h-12 mx-auto text-green-600" strokeWidth={1.5} />
            <div className="space-y-1">
              <h1 className="text-lg font-medium">Email verified</h1>
              <p className="text-sm text-muted-foreground">
                Your email has been verified. You can now use Sleeves.
              </p>
            </div>
            <Button size="sm" onClick={() => navigate("/feed")}>
              Continue to Sleeves
            </Button>
          </>
        ) : (
          <>
            <CircleAlert className="w-12 h-12 mx-auto text-destructive" strokeWidth={1.5} />
            <div className="space-y-1">
              <h1 className="text-lg font-medium">Verification failed</h1>
              <p className="text-sm text-muted-foreground">
                {error || "Unable to verify your email. The link may have expired."}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/")}>
              Back to sign in
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
