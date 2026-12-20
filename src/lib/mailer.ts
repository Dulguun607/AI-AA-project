import "server-only";
import nodemailer from "nodemailer";

// Гэр бүлийн урилга илгээх. 1) Gmail SMTP (SMTP_USER + SMTP_PASS) 2) Resend (RESEND_API_KEY).
// Аль нь ч тохируулаагүй бол { sent: false } — UI холбоосыг хуулж өөрөө илгээх боломж өгнө.

export function mailConfigured(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS) || !!process.env.RESEND_API_KEY;
}

export interface Mail { to: string; subject: string; html: string; text: string }

export async function sendMail(m: Mail): Promise<{ sent: boolean; error?: string }> {
  try {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const port = Number(process.env.SMTP_PORT || 465);
      const t = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await t.sendMail({ from: process.env.MAIL_FROM || `Сошиал мөр <${process.env.SMTP_USER}>`, to: m.to, subject: m.subject, html: m.html, text: m.text });
      return { sent: true };
    }
    if (process.env.RESEND_API_KEY) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.MAIL_FROM || "Сошиал мөр <onboarding@resend.dev>", to: [m.to], subject: m.subject, html: m.html, text: m.text }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
      return { sent: true };
    }
    return { sent: false, error: "not_configured" };
  } catch (e) {
    console.error("[mailer]", e);
    return { sent: false, error: "send_failed" };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function inviteEmail(p: { inviterName: string | null; inviterEmail: string; link: string; expiresAt: string }): Omit<Mail, "to"> {
  const who = p.inviterName ? `${p.inviterName} (${p.inviterEmail})` : p.inviterEmail;
  const until = p.expiresAt.slice(0, 10).replaceAll("-", "/");
  const subject = `${p.inviterName || p.inviterEmail} таныг Сошиал мөр дээр гэр бүлдээ урьж байна`;
  const text = [
    "Сайн байна уу,",
    "",
    `${who} таныг Сошиал мөр дээр гэр бүлдээ урьж байна.`,
    "Баталгаажуулбал гэр бүлээрээ аль үйлчилгээнд тус тусдаа төлж байгаагаа харж, нийлүүлбэл хэр хэмнэхээ мэднэ.",
    "",
    "Хуваалцагдах зүйл: таны төлдөг үйлчилгээг өөр гишүүн бас төлж байвал зөвхөн тэр үйлчилгээний нэр ба дүн.",
    "Хуваалцагдахгүй: бусад захиалга, бүртгэл, эрсдэл, огноо, картын мэдээлэл.",
    "",
    `Урилгыг харах: ${p.link}`,
    `Урилга ${until} хүртэл хүчинтэй. Баталгаажуулахын тулд энэ имэйл ирсэн Gmail хаягаараа нэвтэрнэ.`,
    "",
    "Хэрэв та энэ хүнийг танихгүй бол энэ имэйлийг үл тоомсорлоно уу.",
  ].join("\n");
  const html = `<!DOCTYPE html><html lang="mn"><body style="margin:0;padding:32px 0;background:#FBFBFD;font-family:Inter,-apple-system,'Segoe UI',sans-serif;color:#15171C;">
<table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #E6E6EC;border-radius:12px;">
<tr><td style="padding:24px 32px;border-bottom:1px solid #E6E6EC;font-size:18px;font-weight:600;">Сошиал мөр</td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:24px;">
<h1 style="margin:0 0 20px;font-size:22px;line-height:30px;font-weight:600;">Гэр бүлийн урилга</h1>
<p style="margin:0 0 12px;">Сайн байна уу,</p>
<p style="margin:0 0 12px;"><strong>${esc(who)}</strong> таныг Сошиал мөр дээр гэр бүлдээ урьж байна. Баталгаажуулбал гэр бүлээрээ аль үйлчилгээнд тус тусдаа төлж байгаагаа харж, нийлүүлбэл хэр хэмнэхээ мэднэ.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0 24px;width:100%;background:#FBFBFD;border:1px solid #E6E6EC;border-radius:8px;"><tr><td style="padding:14px 16px;font-size:13px;line-height:20px;">
<strong>Хуваалцагдах:</strong> таны төлдөг үйлчилгээг өөр гишүүн бас төлж байвал зөвхөн тэр үйлчилгээний нэр ба дүн.<br>
<strong>Хуваалцагдахгүй:</strong> бусад захиалга, бүртгэл, эрсдэл, огноо, картын мэдээлэл.
</td></tr></table>
<a href="${esc(p.link)}" style="display:inline-block;background:#2D6BE4;color:#fff;text-decoration:none;font-weight:500;padding:10px 18px;border-radius:8px;">Урилгыг харах</a>
<p style="margin:20px 0 0;font-size:13px;line-height:20px;color:#6B7280;">Урилга ${until} хүртэл хүчинтэй. Баталгаажуулахын тулд энэ имэйл ирсэн Gmail хаягаараа нэвтэрнэ.</p>
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #E6E6EC;font-size:13px;line-height:20px;color:#6B7280;">Хэрэв та энэ хүнийг танихгүй бол энэ имэйлийг үл тоомсорлоно уу.</td></tr>
</table></body></html>`;
  return { subject, html, text };
}
