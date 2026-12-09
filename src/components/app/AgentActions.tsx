import { useState } from 'react';
import { useMutation,useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Pencil,Pause,Play,Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogTitle,DialogDescription } from '@/components/ui/dialog';
import type { Database } from '@/integrations/supabase/types';
import { manageAgent } from '@/lib/dashboard.functions';
import { CreateAgentDialog } from './CreateAgentDialog';
export type Agent = Database['public']['Tables']['agents']['Row'];
export function AgentActions({agent}:{agent:Agent}){
 const [editing,setEditing]=useState(false);const [deleting,setDeleting]=useState(false);const queryClient=useQueryClient();const fn=useServerFn(manageAgent);
 const mutation=useMutation({mutationFn:fn,onSuccess:async()=>{await queryClient.invalidateQueries({queryKey:['dashboard']});await queryClient.invalidateQueries({queryKey:['workspace']});setDeleting(false);}});
 return <><div className="mt-3 flex gap-1"><Button variant="ghost" size="icon" title="Modifier" aria-label={`Modifier ${agent.name}`} onClick={()=>setEditing(true)}><Pencil className="size-4"/></Button><Button variant="ghost" size="icon" disabled={mutation.isPending} title={agent.status==='active'?'Mettre en pause':'Reprendre'} aria-label={agent.status==='active'?`Mettre en pause ${agent.name}`:`Reprendre ${agent.name}`} onClick={()=>mutation.mutate({data:{id:agent.id,action:agent.status==='active'?'pause':'resume'}})}>{agent.status==='active'?<Pause className="size-4"/>:<Play className="size-4"/>}</Button><Button variant="ghost" size="icon" title="Supprimer" aria-label={`Supprimer ${agent.name}`} onClick={()=>setDeleting(true)}><Trash2 className="size-4 text-destructive"/></Button></div>{mutation.error&&<p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}<CreateAgentDialog open={editing} onOpenChange={setEditing} domain={agent.domain} agent={agent}/><Dialog open={deleting} onOpenChange={setDeleting}><DialogContent><DialogTitle>Supprimer {agent.name} ?</DialogTitle><DialogDescription>Ses e-mails et conversations seront également supprimés. Cette action est définitive ; son événement d’audit sera conservé.</DialogDescription><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setDeleting(false)}>Annuler</Button><Button variant="destructive" disabled={mutation.isPending} onClick={()=>mutation.mutate({data:{id:agent.id,action:'delete'}})}>Supprimer définitivement</Button></div></DialogContent></Dialog></>;
}
