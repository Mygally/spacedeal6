import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
import { workspaceQuery } from '@/components/app/WorkspacePages';
export const Route = createFileRoute('/_authenticated/conversations')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());await context.queryClient.ensureQueryData(workspaceQuery('conversations'));},
 head:()=>({meta:[{title:'Conversations — AgentHub'},{name:'description',content:'Suivez les fils d’échanges de vos agents.'},{property:'og:title',content:'Conversations — AgentHub'},{property:'og:description',content:'Suivez les fils d’échanges de vos agents.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="conversations"/>,
});
