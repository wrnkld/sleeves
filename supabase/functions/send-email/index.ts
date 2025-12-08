import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type EmailType = "welcome" | "onboarding" | "custom";

interface EmailRequest {
  to: string;
  type: EmailType;
  data?: {
    username?: string;
    subject?: string;
    html?: string;
  };
}

const emailTemplates = {
  welcome: (username: string) => ({
    subject: "Welcome to Sleeves",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">Welcome to Sleeves</h1>
        <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 16px;">
          Hey${username ? ` ${username}` : ''},
        </p>
        <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 16px;">
          Thanks for joining Sleeves. Start by searching for albums you love, rating them, and building your collection.
        </p>
        <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 24px;">
          Happy listening.
        </p>
        <p style="font-size: 14px; color: #6b7280;">
          — The Sleeves Team
        </p>
      </div>
    `,
  }),

  onboarding: (username: string) => ({
    subject: "Getting started with Sleeves",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 24px;">A few tips to get started</h1>
        <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 16px;">
          Hey${username ? ` ${username}` : ''},
        </p>
        <p style="font-size: 16px; line-height: 1.6; color: #374151; margin-bottom: 16px;">
          Here's how to make the most of Sleeves:
        </p>
        <ul style="font-size: 16px; line-height: 1.8; color: #374151; margin-bottom: 24px; padding-left: 20px;">
          <li><strong>Rate albums</strong> — Use half-star ratings to track what you've listened to</li>
          <li><strong>Mark as Current</strong> — Keep track of what you're spinning right now</li>
          <li><strong>Create lists</strong> — Organize albums into themed collections</li>
          <li><strong>Follow friends</strong> — See what others are listening to in your feed</li>
        </ul>
        <p style="font-size: 14px; color: #6b7280;">
          — The Sleeves Team
        </p>
      </div>
    `,
  }),
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, type, data }: EmailRequest = await req.json();

    console.log(`Sending ${type} email to:`, to);

    let subject: string;
    let html: string;

    if (type === "custom" && data?.subject && data?.html) {
      subject = data.subject;
      html = data.html;
    } else if (type === "welcome" || type === "onboarding") {
      const template = emailTemplates[type](data?.username || "");
      subject = template.subject;
      html = template.html;
    } else {
      throw new Error("Invalid email type or missing custom email data");
    }

    const emailResponse = await resend.emails.send({
      from: "Sleeves <noreply@sleeves.app>",
      to: [to],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-email function:", error);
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
