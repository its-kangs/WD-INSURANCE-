// Sends an email to the agency whenever a new quote request is saved.
// Deliberately includes NO national ID, KRA PIN or logbook: staff read those in the Supabase dashboard.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { record } = await req.json();
  if (!record) return new Response("No record", { status: 400 });

  const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  const html = `
    <h2>New quote request ${esc(record.reference)}</h2>
    <p><b>Name:</b> ${esc(record.full_name) || "(not given)"}<br>
    <b>Phone:</b> ${esc(record.phone)}<br>
    <b>Cover:</b> ${esc(record.cover_type)}</p>
    <p>${esc(record.message)}</p>
    <p>Open the Supabase Table Editor to see the full details.</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "WD Website <onboarding@resend.dev>",
      to: [Deno.env.get("NOTIFY_EMAIL")],
      subject: `New quote request ${record.reference}: ${record.cover_type}`,
      html,
    }),
  });
  return new Response(await res.text(), { status: res.ok ? 200 : 502 });
});
