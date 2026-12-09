import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
import { workspaceQuery } from '@/components/app/WorkspacePages';
export const Route = createFileRoute('/_authenticated/activite')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());await context.queryClient.ensureQueryData(workspaceQuery('activite'));},
 head:()=>({meta:[{title:'Journaux d’activités — AgentHub'},{name:'description',content:'Consultez le journal d’audit de votre espace.'},{property:'og:title',content:'Journaux d’activités — AgentHub'},{property:'og:description',content:'Consultez le journal d’audit de votre espace.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="activite"/>,
});
