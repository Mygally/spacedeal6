import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { sendEmail } from '@/lib/mailgun.functions';
import { manageEmail, saveDraft } from '@/lib/workspace.functions';
import { replySubject } from '@/lib/mail-input';

export type ComposeSeed = { to: string; toName?: string; subject: string; body: string; replyToEmailId?: string; draftId?: string };
const useRefresh = () => { const qc = useQueryClient(); return () => qc.invalidateQueries(); };

export function MailComposer({ agentId, seed, onClose }: { agentId: string; seed: ComposeSeed | null; onClose: () => void }) {
  const [form, setForm] = useState<ComposeSeed>(seed ?? { to: '', subject: '', body: '' });
  const refresh = useRefresh();
  const send = useServerFn(sendEmail); const draft = useServerFn(saveDraft);
  const payload = () => ({ agentId, to: form.to.trim(), subject: form.subject, body: form.body, ...(form.toName ? { toName: form.toName } : {}), ...(form.replyToEmailId ? { replyToEmailId: form.replyToEmailId } : {}), ...(form.draftId ? { draftId: form.draftId } : {}) });
  const sending = useMutation({ mutationFn: () => send({ data: payload() }), onSuccess: () => { void refresh(); onClose(); } });
  const saving = useMutation({ mutationFn: () => draft({ data: payload() }), onSuccess: () => { void refresh(); onClose(); } });
  const error = sending.error ?? saving.error; const busy = sending.isPending || saving.isPending;
  const set = (k: 'to' | 'subject' | 'body') => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }));
  return <Dialog open={Boolean(seed)} onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogTitle>{form.replyToEmailId ? 'Répondre' : form.draftId ? 'Modifier le brouillon' : 'Nouvel e-mail'}</DialogTitle>
      <DialogDescription>L’e-mail part depuis l’adresse officielle de l’agent sélectionné.</DialogDescription>
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); sending.mutate(); }}>
        <label className="block text-sm">Destinataire<Input type="email" required value={form.to} onChange={set('to')} className="mt-1" /></label>
        <label className="block text-sm">Objet<Input required value={form.subject} onChange={set('subject')} className="mt-1" /></label>
        <label className="block text-sm">Message<Textarea required rows={10} value={form.body} onChange={set('body')} className="mt-1" /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error instanceof Error ? error.message : 'Une erreur est survenue.'}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy || !form.to || !form.subject || !form.body} onClick={() => saving.mutate()}>Enregistrer en brouillon</Button>
          <Button type="submit" disabled={busy}>{sending.isPending ? 'Envoi…' : 'Envoyer'}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

type MailRow = { id: string; direction: string; status: string; subject: string; from_address: string; from_name: string | null; to_address: string; to_name: string | null; body_plain: string | null };
export function EmailActions({ email, onCompose, onDone }: { email: MailRow; onCompose: (s: ComposeSeed) => void; onDone: () => void }) {
  const refresh = useRefresh(); const manage = useServerFn(manageEmail);
  const action = useMutation({ mutationFn: (a: 'archive' | 'delete') => manage({ data: { id: email.id, action: a } }), onSuccess: () => { void refresh(); onDone(); } });
  const quoted = `\n\n> ${(email.body_plain ?? '').split('\n').join('\n> ')}`;
  return <div className="mt-4 flex flex-wrap gap-2">
    {email.direction === 'draft'
      ? <Button size="sm" onClick={() => onCompose({ to: email.to_address, ...(email.to_name ? { toName: email.to_name } : {}), subject: email.subject, body: email.body_plain ?? '', draftId: email.id })}>Modifier / envoyer</Button>
      : <Button size="sm" onClick={() => onCompose(email.direction === 'inbound' ? { to: email.from_address, ...(email.from_name ? { toName: email.from_name } : {}), subject: replySubject(email.subject), body: quoted, replyToEmailId: email.id } : { to: email.to_address, subject: replySubject(email.subject), body: quoted, replyToEmailId: email.id })}>Répondre</Button>}
    {email.status !== 'archived' && email.direction !== 'draft' && <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate('archive')}>Archiver</Button>}
    <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => { if (window.confirm('Supprimer définitivement cet e-mail ?')) action.mutate('delete'); }}>Supprimer</Button>
    {action.error && <p role="alert" className="w-full text-sm text-destructive">{action.error instanceof Error ? action.error.message : 'Erreur'}</p>}
  </div>;
}
