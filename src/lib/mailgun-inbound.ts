import { z } from 'zod';

const MAX_SKEW_SECONDS = 15 * 60;
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

/** Mailgun signature: HMAC-SHA256(signingKey, timestamp + token), hex. */
export async function verifyMailgunSignature(key: string, sig: { timestamp: string; token: string; signature: string }, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!key || !sig.timestamp || !sig.token || !/^[0-9a-f]{64}$/i.test(sig.signature)) return false;
  const ts = Number(sig.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > MAX_SKEW_SECONDS) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(sig.timestamp + sig.token)));
  const given = sig.signature.toLowerCase();
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

const addr = (v: string) => {
  const m = /<([^>]+)>/.exec(v);
  return (m?.[1] ?? v).trim().toLowerCase();
};
const displayName = (v: string) => {
  const m = /^\s*"?([^"<]*?)"?\s*</.exec(v);
  return m?.[1]?.trim() || null;
};

export const inboundSchema = z.object({
  recipient: z.email().max(320),
  sender: z.email().max(320),
  senderName: z.string().max(200).nullable(),
  subject: z.string().max(1000),
  bodyPlain: z.string().max(200000),
  bodyHtml: z.string().max(500000),
  messageId: z.string().min(1).max(998),
  inReplyTo: z.string().max(998).nullable(),
  references: z.string().max(10000).nullable(),
});
export type InboundMail = z.infer<typeof inboundSchema>;

/** Normalises Mailgun's form fields (inbound route "forward"/"store and notify"). */
export function parseMailgunInbound(fields: Record<string, string>) {
  const get = (...names: string[]) => {
    for (const n of names) {
      const v = fields[n];
      if (v !== undefined && v !== '') return v;
    }
    return '';
  };
  const signature = { timestamp: get('timestamp', 'signature[timestamp]'), token: get('token', 'signature[token]'), signature: get('signature', 'signature[signature]') };
  const from = get('from', 'From');
  const recipient = addr(get('recipient', 'To', 'to').split(',')[0] ?? '');
  const sender = addr(get('sender') || from);
  const mail = inboundSchema.safeParse({
    recipient,
    sender,
    senderName: from ? displayName(from) : null,
    subject: get('subject', 'Subject'),
    bodyPlain: get('stripped-text', 'body-plain'),
    bodyHtml: get('body-html'),
    messageId: get('Message-Id', 'message-id', 'Message-ID'),
    inReplyTo: get('In-Reply-To', 'in-reply-to') || null,
    references: get('References', 'references') || null,
  });
  return { signature, mail };
}

export const splitAddress = (email: string) => {
  const at = email.lastIndexOf('@');
  return { alias: email.slice(0, at).toLowerCase(), domain: email.slice(at + 1).toLowerCase() };
};
