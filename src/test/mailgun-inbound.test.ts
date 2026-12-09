import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { parseMailgunInbound, splitAddress, verifyMailgunSignature } from '@/lib/mailgun-inbound';

const KEY = 'test-signing-key';
const NOW = 1_800_000_000;
const sign = (timestamp: string, token: string, key = KEY) => createHmac('sha256', key).update(timestamp + token).digest('hex');

describe('verifyMailgunSignature', () => {
  const ts = String(NOW), token = 'abc123token';
  it('accepte une signature valide', async () => {
    expect(await verifyMailgunSignature(KEY, { timestamp: ts, token, signature: sign(ts, token) }, NOW)).toBe(true);
  });
  it('refuse une signature expirée de plus de 15 min', async () => {
    const old = String(NOW - 15 * 60 - 1);
    expect(await verifyMailgunSignature(KEY, { timestamp: old, token, signature: sign(old, token) }, NOW)).toBe(false);
  });
  it('refuse un token corrompu', async () => {
    expect(await verifyMailgunSignature(KEY, { timestamp: ts, token: 'autre', signature: sign(ts, token) }, NOW)).toBe(false);
  });
  it('refuse une clé vide', async () => {
    expect(await verifyMailgunSignature('', { timestamp: ts, token, signature: sign(ts, token) }, NOW)).toBe(false);
  });
});

describe('parseMailgunInbound', () => {
  it('normalise les champs Mailgun', () => {
    const { signature, mail } = parseMailgunInbound({ timestamp: '1', token: 't', signature: 's', recipient: 'Sophie@Agents.Example.com', from: '"Jean Dupont" <Jean@Client.fr>', subject: 'Bonjour', 'body-plain': 'Texte', 'Message-Id': '<m1@x>', 'In-Reply-To': '<m0@x>' });
    expect(signature).toEqual({ timestamp: '1', token: 't', signature: 's' });
    expect(mail.success).toBe(true);
    expect(mail.data).toMatchObject({ recipient: 'sophie@agents.example.com', sender: 'jean@client.fr', senderName: 'Jean Dupont', subject: 'Bonjour', bodyPlain: 'Texte', messageId: '<m1@x>', inReplyTo: '<m0@x>', references: null });
  });
  it('rejette un e-mail sans Message-Id', () => {
    expect(parseMailgunInbound({ recipient: 'a@b.fr', from: 'c@d.fr' }).mail.success).toBe(false);
  });
});

describe('splitAddress', () => {
  it('sépare alias et domaine en minuscules', () => {
    expect(splitAddress('Sophie.Ventes@Agents.Example.com')).toEqual({ alias: 'sophie.ventes', domain: 'agents.example.com' });
  });
});
