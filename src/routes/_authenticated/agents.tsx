import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/app/Dashboard';
import { dashboardQuery } from '@/lib/dashboard-query';
export const Route = createFileRoute('/_authenticated/agents')({
 loader: async ({context})=>{await context.queryClient.ensureQueryData(dashboardQuery());},
 head:()=>({meta:[{title:'Agents IA — AgentHub'},{name:'description',content:'Gérez vos agents IA et leur configuration.'},{property:'og:title',content:'Agents IA — AgentHub'},{property:'og:description',content:'Gérez vos agents IA et leur configuration.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Dashboard section="agents"/>,
});
