import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
import { workspaceQuery } from '@/components/app/WorkspacePages';
export const Route = createFileRoute('/_authenticated/parametres')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());await context.queryClient.ensureQueryData(workspaceQuery('parametres'));},
 head:()=>({meta:[{title:'Paramètres — AgentHub'},{name:'description',content:'Consultez votre profil et la configuration des services.'},{property:'og:title',content:'Paramètres — AgentHub'},{property:'og:description',content:'Consultez votre profil et la configuration des services.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="parametres"/>,
});
