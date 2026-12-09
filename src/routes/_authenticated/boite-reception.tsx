import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
import { workspaceQuery } from '@/components/app/WorkspacePages';
export const Route = createFileRoute('/_authenticated/boite-reception')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());await context.queryClient.ensureQueryData(workspaceQuery('boite-reception'));},
 head:()=>({meta:[{title:'Boîte de réception — AgentHub'},{name:'description',content:'Consultez les e-mails de chaque agent.'},{property:'og:title',content:'Boîte de réception — AgentHub'},{property:'og:description',content:'Consultez les e-mails de chaque agent.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="boite-reception"/>,
});
