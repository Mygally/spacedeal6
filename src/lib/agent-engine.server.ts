import { streamResponse, type ResponsesInputItem } from '@lovable.dev/ai-gateway';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { fromHeader, referencesFor, replySubject } from './mail-input';
import { sendViaMailgun } from './mailgun.server';
import { resolveAgentModel } from './agent-model';

const MAX_ROUNDS = 3;
const MAX_PEER_CONSULTS = 2;
type Ids = { agentId: string; userId: string; contactId: string; conversationId: string; emailId: string };
type Agent = { id: string; name: string; alias: string; role_title: string; personality: string | null; competencies: string | null; objective: string | null; send_mode: string; tools: string[]; model: string | null };

const explanation = { type: 'string', description: 'Pourquoi tu prends cette décision (journal d’audit visible par l’humain).' };
const fn = (name: string, description: string, properties: Record<string, unknown>) => ({
  type: 'function' as const, name, description, strict: true,
  parameters: { type: 'object', properties: { ...properties, explanation }, required: [...Object.keys(properties), 'explanation'], additionalProperties: false },
});
const nullableStr = { type: ['string', 'null'] };

function toolsFor(agent: Agent, hasPeers: boolean) {
  const t = new Set(agent.tools);
  const list = [];
  if (t.has('reply_to_email') || t.has('send_email') || t.has('draft_email')) list.push(fn('reply_to_email', 'Rédige la réponse à l’e-mail reçu, signée de ton nom.', { body: { type: 'string', description: 'Texte complet de la réponse, signature incluse.' } }));
  if (t.has('enrich_contact') || t.has('create_or_update_contact') || t.has('score_lead') || t.has('analyze_sentiment_and_intent')) list.push(fn('enrich_contact', 'Met à jour la fiche du contact avec ce que tu as appris. null = ne pas changer.', {
    name: nullableStr, company: nullableStr, phone: nullableStr, role_title: nullableStr,
    status: { type: ['string', 'null'], enum: ['prospect', 'lead', 'client', 'partenaire', 'inactif', 'opt_out', null] },
    score: { type: ['integer', 'null'], minimum: 0, maximum: 100 },
    sentiment: { type: ['string', 'null'], enum: ['positif', 'neutre', 'negatif', 'urgent', null] },
    note: { ...nullableStr, description: 'Synthèse courte à ajouter aux notes.' },
  }));
  if (hasPeers && t.has('consult_peer_agent')) list.push(fn('consult_peer_agent', 'Pose une question à un autre agent de l’annuaire (sans lui transmettre la boîte mail).', { alias: { type: 'string' }, question: { type: 'string' } }));
  return list;
}

const profile = (a: Pick<Agent, 'name' | 'role_title' | 'personality' | 'competencies' | 'objective'>) =>
  `Tu es ${a.name}, ${a.role_title}.\nPersonnalité : ${a.personality ?? '—'}\nCompétences : ${a.competencies ?? '—'}\nObjectif : ${a.objective ?? '—'}\nTu t’exprimes toujours en ton nom propre et signes « ${a.name} ». Tu n’inventes jamais de faits, prix ou engagements.`;

async function streamFinal(payload: Parameters<typeof streamResponse>[0]) {
  const stream = await streamResponse(payload);
  for await (const ev of stream) if (ev.type === 'response.completed') return ev.response;
  throw new Error('Réponse IA incomplète.');
}

async function log(ids: Ids, action: string, description: string, agentExplanation: string | null, details: Record<string, unknown> = {}, emailId: string | null = ids.emailId) {
  await supabaseAdmin.from('activity_logs').insert({ user_id: ids.userId, agent_id: ids.agentId, contact_id: ids.contactId, conversation_id: ids.conversationId, email_id: emailId, action, description, agent_explanation: agentExplanation, details: details as never });
}

export async function runAgentOnInbound(ids: Ids) {
  const [agentR, emailR, contactR, historyR, peersR] = await Promise.all([
    supabaseAdmin.from('agents').select('id,name,alias,role_title,personality,competencies,objective,send_mode,tools,status,model').eq('id', ids.agentId).eq('user_id', ids.userId).maybeSingle(),
    supabaseAdmin.from('emails').select('subject,body_plain,from_address,from_name,mailgun_message_id,references_header').eq('id', ids.emailId).eq('agent_id', ids.agentId).maybeSingle(),
    supabaseAdmin.from('contacts').select('email,name,company,role_title,status,score,sentiment,notes').eq('id', ids.contactId).eq('user_id', ids.userId).maybeSingle(),
    supabaseAdmin.from('emails').select('direction,subject,body_plain,created_at').eq('agent_id', ids.agentId).eq('contact_id', ids.contactId).neq('id', ids.emailId).in('direction', ['inbound', 'outbound']).order('created_at', { ascending: false }).limit(8),
    supabaseAdmin.from('agents').select('id,name,alias,role_title,personality,competencies,objective,model').eq('user_id', ids.userId).eq('status', 'active').neq('id', ids.agentId),
  ]);
  const agent = agentR.data as (Agent & { status: string }) | null;
  const email = emailR.data;
  const contact = contactR.data;
  if (!agent || agent.status !== 'active' || !email || !contact) return;
  const peers = peersR.data ?? [];
  const tools = toolsFor(agent, peers.length > 0);
  if (!tools.length) return;

  const history = (historyR.data ?? []).reverse().map((h) => `[${h.created_at} ${h.direction === 'inbound' ? 'reçu' : 'envoyé'}] ${h.subject}\n${(h.body_plain ?? '').slice(0, 2000)}`).join('\n---\n');
  const directory = peers.map((p) => `- ${p.alias} : ${p.name}, ${p.role_title}${p.competencies ? ` (${p.competencies.slice(0, 200)})` : ''}`).join('\n');
  const input: ResponsesInputItem[] = [{
    role: 'user',
    content: `Fiche contact : ${JSON.stringify(contact)}\n\nHistorique récent avec ce contact :\n${history || '(aucun)'}\n\nAnnuaire des autres agents :\n${directory || '(aucun)'}\n\nNOUVEL E-MAIL de ${email.from_name ?? ''} <${email.from_address}>\nObjet : ${email.subject}\n\n${(email.body_plain ?? '').slice(0, 12000)}`,
  }];
  const instructions = `${profile(agent)}\nTraite l’e-mail reçu avec les outils disponibles : réponds via reply_to_email (une seule fois), enrichis le contact si tu apprends quelque chose, consulte un pair uniquement si nécessaire. Chaque outil exige une explication de ta décision.`;

  let replied = false;
  let consults = 0;
  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const res = await streamFinal({ model: resolveAgentModel(agent.model), instructions, input, tools, reasoning: { effort: 'low' } });
      const calls = res.output.filter((o) => o.type === 'function_call');
      if (!calls.length) break;
      input.push(...(res.output as ResponsesInputItem[]));
      for (const call of calls) {
        let args: Record<string, unknown> = {};
        try { args = JSON.parse(call.arguments) as Record<string, unknown>; } catch { /* empty */ }
        const why = typeof args['explanation'] === 'string' ? args['explanation'] : null;
        let output = 'ok';
        if (call.name === 'reply_to_email' && !replied && typeof args['body'] === 'string' && args['body'].trim()) {
          replied = true;
          output = await reply(ids, agent, email, contact.email, contact.name, args['body'], why);
        } else if (call.name === 'enrich_contact') {
          output = await enrich(ids, contact.notes, args, why);
        } else if (call.name === 'consult_peer_agent') {
          const peer = peers.find((p) => p.alias.toLowerCase() === String(args['alias'] ?? '').toLowerCase());
          if (consults >= MAX_PEER_CONSULTS) output = 'Limite de consultations atteinte.';
          else if (!peer || typeof args['question'] !== 'string') output = 'Agent introuvable dans l’annuaire.';
          else { consults++; output = await consult(ids, agent, peer, args['question'], why); }
        } else output = 'Action ignorée.';
        input.push({ type: 'function_call_output', call_id: call.call_id, output });
      }
      if (replied) break;
    }
  } catch (e) {
    await log(ids, 'agent_error', `Échec du traitement IA par ${agent.name}`, null, { error: e instanceof Error ? e.message : 'unknown' });
  }
}

async function reply(ids: Ids, agent: Agent, parent: { subject: string; mailgun_message_id: string | null; references_header: string | null }, to: string, toName: string | null, body: string, why: string | null) {
  const domain = process.env['MAILGUN_DOMAIN'] ?? '';
  const subject = replySubject(parent.subject);
  const from = fromHeader(agent.name, agent.alias, domain || 'invalid');
  const inReplyTo = parent.mailgun_message_id;
  const references = referencesFor(parent);
  const autonomous = agent.send_mode === 'autonomous' && !!domain && !!process.env['MAILGUN_API_KEY'];
  const messageId = `<${crypto.randomUUID()}@${domain || 'local'}>`;
  const ins = await supabaseAdmin.from('emails').insert({
    user_id: ids.userId, agent_id: agent.id, contact_id: ids.contactId, conversation_id: ids.conversationId,
    direction: autonomous ? 'outbound' : 'draft', status: autonomous ? 'queued' : 'draft', from_address: `${agent.alias}@${domain}`, from_name: agent.name,
    to_address: to, to_name: toName, subject, body_plain: body, in_reply_to: inReplyTo, references_header: references, mailgun_message_id: autonomous ? messageId : null, is_read: true,
  }).select('id').single();
  if (ins.error) throw new Error(ins.error.message);
  if (!autonomous) {
    await log(ids, 'draft_created', `${agent.name} a préparé un brouillon de réponse à ${to}`, why, {}, ins.data.id);
    return 'Brouillon enregistré pour validation humaine.';
  }
  try {
    await sendViaMailgun({ from, to, subject, text: body, messageId, inReplyTo, references });
    await supabaseAdmin.from('emails').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', ins.data.id);
    await supabaseAdmin.from('conversations').update({ status: 'waiting_reply', last_message_at: new Date().toISOString() }).eq('id', ids.conversationId);
    await log(ids, 'email_sent', `${agent.name} a répondu à ${to}`, why, {}, ins.data.id);
    return 'Réponse envoyée.';
  } catch (e) {
    await supabaseAdmin.from('emails').update({ status: 'failed' }).eq('id', ins.data.id);
    await log(ids, 'email_failed', `Échec d’envoi à ${to}`, why, { error: e instanceof Error ? e.message : 'unknown' }, ins.data.id);
    return 'Échec de l’envoi.';
  }
}

async function enrich(ids: Ids, notes: string | null, a: Record<string, unknown>, why: string | null) {
  const patch: Record<string, unknown> = {};
  for (const k of ['name', 'company', 'phone', 'role_title', 'status', 'sentiment'] as const) if (typeof a[k] === 'string' && a[k]) patch[k] = a[k];
  if (typeof a['score'] === 'number') patch['score'] = Math.max(0, Math.min(100, Math.round(a['score'])));
  if (typeof a['note'] === 'string' && a['note'].trim()) patch['notes'] = [notes, `[${new Date().toISOString().slice(0, 10)}] ${a['note'].trim()}`].filter(Boolean).join('\n');
  if (!Object.keys(patch).length) return 'Rien à mettre à jour.';
  const r = await supabaseAdmin.from('contacts').update({ ...patch, enriched_by_agent_id: ids.agentId, updated_at: new Date().toISOString() }).eq('id', ids.contactId).eq('user_id', ids.userId);
  if (r.error) return 'Mise à jour refusée.';
  await log(ids, 'contact_enriched', 'Fiche contact enrichie', why, { changes: patch });
  return 'Contact mis à jour.';
}

async function consult(ids: Ids, agent: Agent, peer: { id: string; name: string; alias: string; role_title: string; personality: string | null; competencies: string | null; objective: string | null; model: string | null }, question: string, why: string | null) {
  let answer = '';
  let status: 'completed' | 'failed' = 'completed';
  try {
    const res = await streamFinal({ model: resolveAgentModel(peer.model), instructions: `${profile(peer)}\nUn collègue (${agent.name}) te consulte. Réponds brièvement et précisément ; tu ne peux consulter personne d’autre.`, input: [{ role: 'user', content: question.slice(0, 4000) }], reasoning: { effort: 'low' } });
    answer = res.output.flatMap((o) => (o.type === 'message' ? o.content : [])).map((c) => (c.type === 'output_text' ? c.text : '')).join('').trim();
  } catch { status = 'failed'; }
  await supabaseAdmin.from('peer_consultations').insert({ user_id: ids.userId, requester_agent_id: agent.id, consulted_agent_id: peer.id, contact_id: ids.contactId, query: question, response: answer || null, status });
  await log(ids, 'peer_consulted', `${agent.name} a consulté ${peer.name}`, why, { question, status });
  return status === 'completed' ? `Réponse de ${peer.name} : ${answer}` : 'Consultation échouée.';
}
