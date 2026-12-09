import {describe,it,expect} from 'vitest';
import {agentInput} from '@/lib/agent-input';
const input={name:'Claire',role_title:'Commerciale',alias:'claire',domain:'agents.exemple.fr',personality:'',competencies:'',objective:'Qualifier les prospects',model:'google/gemini-2.5-flash',tools:['draft_email'],status:'active',send_mode:'draft'};
describe('Configuration des agents',()=>{
 it('accepte le mode brouillon à valider',()=>{expect(agentInput.parse(input).send_mode).toBe('draft');});
 it('accepte le mode autonome',()=>{expect(agentInput.parse({...input,send_mode:'autonomous'}).send_mode).toBe('autonomous');});
 it('refuse une adresse complète à la place d’un alias',()=>{expect(agentInput.safeParse({...input,alias:'claire@autre.fr'}).success).toBe(false);});
 it('refuse un outil hors catalogue',()=>{expect(agentInput.safeParse({...input,tools:['delete_other_agent']}).success).toBe(false);});
});
