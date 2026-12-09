export const DEFAULT_AGENT_MODEL = 'openai/gpt-6-astra' as const;
const SUPPORTED = ['openai/gpt-6-astra', 'openai/gpt-5', 'openai/gpt-5-mini', 'openai/gpt-5.4', 'openai/gpt-5.4-mini'] as const;
export type AgentModel = (typeof SUPPORTED)[number];
/** Tool calls use the Responses API (OpenAI models only). Maps the model chosen on an agent to a Gateway text model; unknown values fall back to the default. */
export function resolveAgentModel(model: string | null | undefined): AgentModel {
  const m = (model ?? '').trim().toLowerCase();
  return (SUPPORTED as readonly string[]).includes(m) ? (m as AgentModel) : DEFAULT_AGENT_MODEL;
}
