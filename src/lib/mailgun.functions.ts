import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { composeInput, referencesFor, replySubject } from './mail-input';
import { sendViaMailgun } from './mailgun.server';

export const sendEmail = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => composeInput.parse(input)).handler(async ({ data, context }) => {
  const { supabase, userId } = context;
  const domain = process.env['MAILGUN_DOMAIN'];
  if (!process.env['MAILGUN_API_KEY'] || !domain) throw new Error('Mailgun n’est pas configuré (MAILGUN_API_KEY, MAILGUN_DOMAIN).');
  let parent: { mailgun_message_id: string | null; references_header: string | null; subject: string } | null = null;
  if (data.replyToEmailId) {
    const r = await supabase.from('emails').select('mailgun_message_id,references_header,subject').eq('id', data.replyToEmailId).eq('user_id', userId).eq('agent_id', data.agentId).maybeSingle();
    if (r.error) throw new Error(r.error.message);
    if (!r.data) throw new Error('E-mail d’origine introuvable pour cet agent.');
    parent = r.data;
  }
  const subject = parent ? replySubject(data.subject) : data.subject;
  const inReplyTo = parent?.mailgun_message_id ?? null;
  const references = referencesFor(parent);
  const prepared = await supabase.rpc('prepare_outbound_mailgun_email', { p_agent_id: data.agentId, p_to_address: data.to, p_to_name: data.toName ?? '', p_subject: subject, p_body_plain: data.body, p_body_html: '', ...(inReplyTo ? { p_in_reply_to: inReplyTo } : {}), p_agent_explanation: 'Envoi manuel validé par l’utilisateur.' });
  if (prepared.error) throw new Error(prepared.error.message);
  const out = prepared.data as { email_id: string; from_header: string; conversation_id: string };
  const messageId = `<${crypto.randomUUID()}@${domain}>`;
  try {
    const sent = await sendViaMailgun({ from: out.from_header, to: data.to, subject, text: data.body, messageId, inReplyTo, references });
    await supabase.from('emails').update({ status: 'sent', mailgun_message_id: messageId, references_header: references, is_read: true, metadata: { mailgun_response: sent.response } }).eq('id', out.email_id).eq('user_id', userId);
  } catch (e) {
    await supabase.from('emails').update({ status: 'failed', mailgun_message_id: messageId }).eq('id', out.email_id).eq('user_id', userId);
    await supabase.from('activity_logs').insert({ user_id: userId, agent_id: data.agentId, conversation_id: out.conversation_id, email_id: out.email_id, action: 'email_failed', description: `Échec d’envoi à ${data.to}`, details: { error: e instanceof Error ? e.message : 'unknown' } });
    throw e;
  }
  if (data.draftId) await supabase.from('emails').delete().eq('id', data.draftId).eq('user_id', userId).eq('direction', 'draft');
  return { emailId: out.email_id };
});
