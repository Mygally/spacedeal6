import {describe,it,expect,vi} from 'vitest';
const getUser=vi.hoisted(()=>vi.fn());
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{getUser}}}));
import {Route} from '@/routes/_authenticated/route';
async function check(){
 const guard=Route.options.beforeLoad;
 if(typeof guard!=='function') throw new Error('Garde absente');
 return guard({} as NonNullable<Parameters<typeof guard>[0]>);
}
describe('Accès au tableau de bord',()=>{
 it('refuse un visiteur sans session',async()=>{getUser.mockResolvedValue({data:{user:null},error:null});await expect(check()).rejects.toMatchObject({options:{to:'/'}});});
 it('refuse une session rejetée par Supabase',async()=>{getUser.mockResolvedValue({data:{user:null},error:{message:'Invalid token'}});await expect(check()).rejects.toMatchObject({options:{to:'/'}});});
 it('accepte un utilisateur validé par Supabase',async()=>{getUser.mockResolvedValue({data:{user:{id:'owner'}},error:null});await expect(check()).resolves.toMatchObject({user:{id:'owner'}});});
});
