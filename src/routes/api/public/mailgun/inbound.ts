import { createFileRoute } from '@tanstack/react-router';
import { parseMailgunInbound, splitAddress, verifyMailgunSignature } from '@/lib/mailgun-inbound';

export const Route = createFileRoute('/api/public/mailgun/inbound')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env['MAILGUN_WEBHOOK_SIGNING_KEY'];
        if (!key) return new Response('Not configured', { status: 503 });
        let fields: Record<string, string> = {};
        try {
          const form = await request.formData();
          form.forEach((v, k) => { if (typeof v === 'string') fields[k] = v; });
        } catch {
          return new Response('Bad request', { status: 400 });
        }
        const { signature, mail } = parseMailgunInbound(fields);
        if (!(await verifyMailgunSignature(key, signature))) return new Response('Invalid signature', { status: 401 });
        if (!mail.success) return new Response('Invalid payload', { status: 406 });
        const m = mail.data;
        fields = {};

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { alias, domain } = splitAddress(m.recipient);
        const mailgunDomain = (process.env['MAILGUN_DOMAIN'] ?? '').toLowerCase();
        const found = await supabaseAdmin.from('agents').select('id,domain').ilike('alias', alias).eq('status', 'active');
        if (found.error) { console.error('inbound agent lookup', found.error.message); return new Response('Error', { status: 500 }); }
        const exact = (found.data ?? []).filter((a) => a.domain.toLowerCase() === domain);
        const candidates = exact.length ? exact : domain === mailgunDomain ? (found.data ?? []) : [];
        const agent = candidates.length === 1 ? candidates[0] : undefined;
        if (!agent) return new Response('Unknown recipient', { status: 406 });

        const res = await supabaseAdmin.rpc('ingest_inbound_email_for_agent', {
          p_agent_id: agent.id, p_recipient_email: m.recipient, p_sender_email: m.sender, p_sender_name: m.senderName ?? '',
          p_subject: m.subject, p_body_plain: m.bodyPlain, p_body_html: m.bodyHtml, p_mailgun_message_id: m.messageId.trim(),
          p_in_reply_to: m.inReplyTo?.trim() ?? '', p_references: m.references ?? '',
          p_payload: { recipient: m.recipient, sender: m.sender, subject: m.subject, message_id: m.messageId },
        });
        if (res.error) { console.error('inbound ingest', res.error.message); return new Response('Error', { status: 500 }); }
        const out = res.data as { success: boolean; duplicate?: boolean; agent_id?: string; user_id?: string; contact_id?: string; conversation_id?: string; email_id?: string };
        if (!out.success) return new Response('Unknown recipient', { status: 406 });
        if (out.duplicate || !out.agent_id || !out.user_id || !out.contact_id || !out.conversation_id || !out.email_id) return new Response('ok');

        try {
          const { runAgentOnInbound } = await import('@/lib/agent-engine.server');
          await runAgentOnInbound({ agentId: out.agent_id, userId: out.user_id, contactId: out.contact_id, conversationId: out.conversation_id, emailId: out.email_id });
        } catch (e) {
          console.error('agent engine', e instanceof Error ? e.message : e);
        }
        return new Response('ok');
      },
    },
  },
});
