import { describe, expect, it } from 'vitest';
import { composeInput, emailActionInput, fromHeader, mailgunApiBase, referencesFor, replySubject } from '@/lib/mail-input';
const id = '11111111-1111-4111-8111-111111111111';
describe('mail rules', () => {
  it('forces the from header to agent name and alias', () => { expect(fromHeader('Alice "X"', 'alice', 'agents.ex.com')).toBe('Alice X <alice@agents.ex.com>'); });
  it('chains References with the parent Message-ID', () => {
    expect(referencesFor({ mailgun_message_id: '<b@d>', references_header: '<a@d>' })).toBe('<a@d> <b@d>');
    expect(referencesFor({ mailgun_message_id: null, references_header: null })).toBeNull();
  });
  it('prefixes replies once', () => { expect(replySubject('Devis')).toBe('Re: Devis'); expect(replySubject('RE: Devis')).toBe('RE: Devis'); });
  it('selects the EU Mailgun host', () => { expect(mailgunApiBase('eu')).toBe('https://api.eu.mailgun.net'); expect(mailgunApiBase(undefined)).toBe('https://api.mailgun.net'); });
  it('rejects invalid recipients and unknown actions', () => {
    expect(composeInput.safeParse({ agentId: id, to: 'pas-un-email', subject: 's', body: 'b' }).success).toBe(false);
    expect(emailActionInput.safeParse({ id, action: 'forward' }).success).toBe(false);
  });
});
