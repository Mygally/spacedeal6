import { z } from 'zod';
export const AGENT_TOOLS = ['send_email','reply_to_email','draft_email','archive_or_delete_email','schedule_followup','get_contact_profile','create_or_update_contact','enrich_contact','update_deal_stage','consult_peer_agent','transfer_prospect','search_knowledge_base','search_web','log_audit_action','request_human_intervention','calculate_quote','generate_pdf_proposal','score_lead','analyze_sentiment_and_intent'] as const;
export const agentInput = z.object({
 name: z.string().trim().min(1).max(100), role_title: z.string().trim().min(1).max(200),
 alias: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{0,63}$/),
 domain: z.string().trim().toLowerCase().regex(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/),
 personality: z.string().trim().max(10000), competencies: z.string().trim().max(10000), objective: z.string().trim().min(1).max(10000),
 model: z.string().trim().min(1).max(100), tools: z.array(z.enum(AGENT_TOOLS)),
 status: z.enum(['active','paused']), send_mode: z.enum(['draft','autonomous']),
});
export type AgentInput = z.infer<typeof agentInput>;
