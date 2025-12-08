import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const hookSecret = Deno.env.get("SEND_EMAIL_HOOK_SECRET") as string;

interface EmailPayload {
  user: {
    email: string;
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    site_url: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const payload = await req.text();
    const headers = Object.fromEntries(req.headers);
    
    // Verify the webhook signature
    const wh = new Webhook(hookSecret);
    const { user, email_data } = wh.verify(payload, headers) as EmailPayload;
    
    console.log("Auth email hook received:", email_data.email_action_type, "for", user.email);

    const { token, token_hash, redirect_to, email_action_type, site_url } = email_data;
    
    // Build the confirmation URL
    const confirmUrl = `${site_url}/auth/v1/verify?token=${token_hash}&type=${email_action_type}&redirect_to=${redirect_to}`;

    let subject: string;
    let html: string;

    switch (email_action_type) {
      case "signup":
      case "email":
        subject = "Confirm your Sleeves account";
        html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">Confirm your email</h1>
            <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 24px;">
              Click the button below to confirm your email address and activate your Sleeves account.
            </p>
            <a href="${confirmUrl}" style="display: inline-block; background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 500;">
              Confirm email
            </a>
            <p style="font-size: 14px; color: #6b7280; margin-top: 32px;">
              Or copy and paste this code: <strong>${token}</strong>
            </p>
            <p style="font-size: 14px; color: #6b7280; margin-top: 24px;">
              — The Sleeves Team
            </p>
          </div>
        `;
        break;
        
      case "recovery":
      case "magiclink":
        subject = "Reset your Sleeves password";
        html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">Reset your password</h1>
            <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 24px;">
              Click the button below to reset your password.
            </p>
            <a href="${confirmUrl}" style="display: inline-block; background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 500;">
              Reset password
            </a>
            <p style="font-size: 14px; color: #6b7280; margin-top: 24px;">
              If you didn't request this, you can safely ignore this email.
            </p>
            <p style="font-size: 14px; color: #6b7280; margin-top: 24px;">
              — The Sleeves Team
            </p>
          </div>
        `;
        break;
        
      default:
        subject = "Sleeves notification";
        html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">Action required</h1>
            <a href="${confirmUrl}" style="display: inline-block; background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 500;">
              Click here
            </a>
          </div>
        `;
    }

    const { error } = await resend.emails.send({
      from: "Sleeves <noreply@sleeves.app>",
      to: [user.email],
      subject,
      html,
    });

    if (error) {
      console.error("Resend error:", error);
      throw error;
    }

    console.log("Email sent successfully via Resend to:", user.email);

    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Auth email hook error:", error);
    return new Response(
      JSON.stringify({
        error: {
          http_code: error.code || 500,
          message: error.message,
        },
      }),
      {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};

serve(handler);
