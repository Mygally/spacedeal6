import { describe,it,expect } from 'vitest';
import { agentActionInput,workspaceInput } from '@/lib/workspace-input';
const id='a12bd30a-9549-4cd0-9917-6716eac128b8';
describe('Gestion des agents',()=>{
 for(const action of ['pause','resume','delete'])it(`accepte ${action} sur un agent identifié`,()=>{expect(agentActionInput.parse({action,id})).toEqual({action,id});});
 it('refuse une modification sans configuration complète',()=>{expect(agentActionInput.safeParse({id,action:'update',agent:{name:'Claire'}}).success).toBe(false);});
 it('refuse un identifiant arbitraire',()=>{expect(agentActionInput.safeParse({id:'other-user',action:'delete'}).success).toBe(false);});
});
describe('Boîte par agent',()=>{
 it('transmet uniquement l’agent demandé',()=>{expect(workspaceInput.parse({section:'boite-reception',agentId:id}).agentId).toBe(id);});
 it('refuse les pages négatives',()=>{expect(workspaceInput.safeParse({section:'contacts',page:-1}).success).toBe(false);});
});
