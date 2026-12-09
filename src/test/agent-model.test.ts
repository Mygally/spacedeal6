import { describe, expect, it } from 'vitest';
import { resolveAgentModel } from '@/lib/agent-model';

describe('resolveAgentModel', () => {
  it('garde un modèle Gateway supporté', () => expect(resolveAgentModel('openai/gpt-5-mini')).toBe('openai/gpt-5-mini'));
  it('retombe sur openai/gpt-6-astra pour un modèle inconnu ou vide', () => {
    expect(resolveAgentModel('anthropic/claude-3-5-sonnet')).toBe('openai/gpt-6-astra');
    expect(resolveAgentModel('google/gemini-2.5-flash')).toBe('openai/gpt-6-astra');
    expect(resolveAgentModel(null)).toBe('openai/gpt-6-astra');
  });
});
