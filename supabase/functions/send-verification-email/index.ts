import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

interface VerificationRequest {
  userId: string;
  email: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, email }: VerificationRequest = await req.json();

    console.log("Sending verification email to:", email);

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Generate token and expiry (24 hours)
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Store the token
    const { error: tokenError } = await supabaseAdmin
      .from("email_verification_tokens")
      .insert({
        user_id: userId,
        token,
        expires_at: expiresAt,
      });

    if (tokenError) {
      console.error("Token insert error:", tokenError);
      throw new Error("Failed to create verification token");
    }

    // Build verification URL
    const siteUrl = Deno.env.get("SITE_URL") || "https://sleeves.app";
    const verifyUrl = `${siteUrl}/verify-email?token=${token}`;

    // Send email via Resend
    const { error: emailError } = await resend.emails.send({
      from: "Sleeves <noreply@sleeves.app>",
      to: [email],
      subject: "Verify your email",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">Verify your email</h1>
          <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 24px;">
            Click the button below to verify your email address and start using Sleeves.
          </p>
          <a href="${verifyUrl}" style="display: inline-block; background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 500;">
            Verify email
          </a>
          <p style="font-size: 14px; color: #6b7280; margin-top: 32px;">
            This link expires in 24 hours. If you didn't create an account, you can ignore this email.
          </p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 24px;">
            — The Sleeves Team
          </p>
        </div>
      `,
    });

    if (emailError) {
      console.error("Resend error:", emailError);
      throw new Error("Failed to send verification email");
    }

    console.log("Verification email sent successfully to:", email);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-verification-email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
