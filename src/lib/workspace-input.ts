import { z } from 'zod';
import { agentInput } from './agent-input';
export const agentActionInput = z.discriminatedUnion('action', [
 z.object({ action: z.literal('update'), id: z.uuid(), agent: agentInput }),
 z.object({ action: z.enum(['pause','resume','delete']), id: z.uuid() }),
]);
export const workspaceInput = z.object({ section: z.enum(['contacts','boite-reception','conversations','activite','parametres']), page: z.number().int().min(0).default(0), agentId: z.uuid().optional(), contactId: z.uuid().optional(), conversationId: z.uuid().optional() });
