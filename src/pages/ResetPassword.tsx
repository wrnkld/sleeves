import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Disc3 } from "lucide-react";
import { toast } from "sonner";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      toast.error("Invalid reset link");
      navigate("/");
    }
  }, [token, navigate]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("verify-reset-token", {
        body: { token, newPassword: password },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Password updated successfully");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return null;
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-background flex items-center justify-center">
      <div className="bg-background border border-border p-8 md:p-12 text-left space-y-4 w-full max-w-[26rem] mx-4">
        <div className="flex items-center gap-2">
          <Disc3 className="w-6 h-6" />
          <h1 className="text-lg font-medium">Reset password</h1>
        </div>
        <p className="text-sm text-muted-foreground">Enter your new password below.</p>
        
        <form onSubmit={handleReset} className="space-y-3 pt-2">
          <div className="space-y-1">
            <Label htmlFor="password" className="text-sm">New password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="confirmPassword" className="text-sm">Confirm password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <Button type="submit" size="sm" className="w-full" disabled={loading}>
            {loading ? "Loading..." : "Update password"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
