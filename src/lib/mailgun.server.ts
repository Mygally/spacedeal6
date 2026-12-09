import { mailgunApiBase } from './mail-input';
export type OutboundMail = { from: string; to: string; subject: string; text: string; messageId: string; inReplyTo: string | null; references: string | null };
export async function sendViaMailgun(mail: OutboundMail) {
  const key = process.env['MAILGUN_API_KEY'];
  const domain = process.env['MAILGUN_DOMAIN'];
  if (!key || !domain) throw new Error('Mailgun n’est pas configuré (MAILGUN_API_KEY, MAILGUN_DOMAIN).');
  const form = new URLSearchParams({ from: mail.from, to: mail.to, subject: mail.subject, text: mail.text, 'h:Message-Id': mail.messageId });
  if (mail.inReplyTo) form.set('h:In-Reply-To', mail.inReplyTo);
  if (mail.references) form.set('h:References', mail.references);
  const res = await fetch(`${mailgunApiBase(process.env['MAILGUN_REGION'])}/v3/${domain}/messages`, { method: 'POST', headers: { Authorization: `Basic ${btoa(`api:${key}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
  const text = await res.text();
  if (!res.ok) { console.error(`Mailgun [${res.status}]: ${text}`); throw new Error(`Échec de l’envoi Mailgun (${res.status}).`); }
  return { domain, response: text };
}
