import { z } from 'zod';
const body = { agentId: z.uuid(), to: z.email().max(320), toName: z.string().trim().max(200).optional(), subject: z.string().trim().min(1).max(500), body: z.string().trim().min(1).max(50000), replyToEmailId: z.uuid().optional(), draftId: z.uuid().optional() };
export const composeInput = z.object(body);
export const emailActionInput = z.object({ id: z.uuid(), action: z.enum(['archive', 'delete']) });
export type ComposeInput = z.infer<typeof composeInput>;
export const mailgunApiBase = (region: string | undefined) => (region?.toLowerCase() === 'eu' ? 'https://api.eu.mailgun.net' : 'https://api.mailgun.net');
export const fromHeader = (name: string, alias: string, domain: string) => `${name.replace(/[<>"\r\n]/g, '').trim()} <${alias}@${domain}>`;
export const replySubject = (subject: string) => (/^re\s*:/i.test(subject) ? subject : `Re: ${subject}`);
export const referencesFor = (parent: { mailgun_message_id: string | null; references_header: string | null } | null) => {
  if (!parent?.mailgun_message_id) return null;
  return [parent.references_header, parent.mailgun_message_id].filter(Boolean).join(' ');
};
