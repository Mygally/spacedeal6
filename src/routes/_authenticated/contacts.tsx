import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
import { workspaceQuery } from '@/components/app/WorkspacePages';
export const Route = createFileRoute('/_authenticated/contacts')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());await context.queryClient.ensureQueryData(workspaceQuery('contacts'));},
 head:()=>({meta:[{title:'Contacts — AgentHub'},{name:'description',content:'Consultez les contacts et leur fil d’activité.'},{property:'og:title',content:'Contacts — AgentHub'},{property:'og:description',content:'Consultez les contacts et leur fil d’activité.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="contacts"/>,
});
