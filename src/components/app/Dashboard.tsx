import { useNavigate, Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Bot, Users, Inbox, MessagesSquare, BookOpen, ScrollText, Settings,
  Plus, Mail, Send, Target, TrendingUp, Search, Menu, Activity,
} from "lucide-react";

import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { dashboardQuery } from '@/lib/dashboard-query';
import { AgentActions } from './AgentActions';
import { WorkspacePages, type Section } from './WorkspacePages';
import { CreateAgentDialog } from './CreateAgentDialog';
import { Button } from '@/components/ui/button';
const utc = (value: string) => new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'UTC'}).format(new Date(value)) + ' UTC';
const NAV = [
  { label: "Tableau de bord", path: "/tableau-de-bord", icon: LayoutDashboard },
  { label: "Agents IA", path: "/agents", icon: Bot },
  { label: "Contacts", path: "/contacts", icon: Users },
  { label: "Boîte de réception", path: "/boite-reception", icon: Inbox, badge: 0 },
  { label: "Conversations", path: "/conversations", icon: MessagesSquare },
  { label: "Base de connaissances", icon: BookOpen },
  { label: "Journaux d'activités", path: "/activite", icon: ScrollText },
  { label: "Paramètres", path: "/parametres", icon: Settings },
] as const;

const KPIS = [
  { label: "Agents actifs", icon: Bot, color: "bg-indigo-100 text-indigo-600" },
  { label: "Contacts", path: "/contacts", icon: Users, color: "bg-sky-100 text-sky-600" },
  { label: "Mails reçus", icon: Mail, color: "bg-emerald-100 text-emerald-600" },
  { label: "Mails envoyés", icon: Send, color: "bg-violet-100 text-violet-600" },
  { label: "Opportunités", icon: Target, color: "bg-amber-100 text-amber-600" },
  { label: "Taux de réponse", icon: TrendingUp, color: "bg-rose-100 text-rose-600", suffix: " %" },
];

function Sidebar({ onClose, onCreate, unread }: { onClose?: () => void; onCreate: () => void; unread: number }) {
  const location=useLocation();
  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar p-5 text-sidebar-foreground">
      <div className="mb-8 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"><Bot className="size-5" /></div>
        <div className="min-w-0">
          <p className="font-semibold text-sidebar-primary-foreground">AgentHub</p>
          <p className="text-xs text-muted-foreground">Des agents qui travaillent pour vous</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map(n => ('path' in n ? <Button variant="ghost" asChild key={n.label} className={`justify-start gap-3 ${location.pathname===n.path?'bg-sidebar-accent text-sidebar-primary-foreground':''}`}><Link to={n.path} onClick={onClose}><n.icon className="size-4 shrink-0"/><span className="flex-1">{n.label}</span>{'badge' in n&&unread>0&&<span className="rounded-full bg-sidebar-primary px-2 text-xs text-sidebar-primary-foreground">{unread}</span>}</Link></Button> : <Button disabled variant="ghost" className="justify-start gap-3" key={n.label}><n.icon className="size-4"/>{n.label}</Button>))}
      </nav>
      <Button variant="ghost" onClick={onCreate} className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-indigo-500 py-2.5 text-sm font-medium text-sidebar-primary-foreground hover:bg-indigo-400">
        <Plus className="size-4" /> Créer un agent
      </Button>
    </aside>
  );
}

function Empty({ icon: Icon, title, text }: { icon: typeof Mail; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-full bg-slate-100 text-muted-foreground"><Icon className="size-5" /></div>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-slate-500">{text}</p>
    </div>
  );
}

export function Dashboard({section='tableau-de-bord'}:{section?:Section}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("Tous");
  const [creating,setCreating] = useState(false);
  const [search,setSearch] = useState('');
  const [signingOut,setSigningOut] = useState(false);
  const [error,setError] = useState('');
  const { data } = useSuspenseQuery(dashboardQuery());
  const queryClient=useQueryClient(); const navigate=useNavigate();
  useEffect(()=>{
    const channel=supabase.channel(`dashboard-${crypto.randomUUID()}`);
    for (const table of ['agents','contacts','emails','conversations','activity_logs']) {
      for (const event of ['INSERT','UPDATE'] as const) channel.on('postgres_changes',{event,schema:'public',table,filter:`user_id=eq.${data.userId}`},()=>{void queryClient.invalidateQueries({queryKey:['dashboard']});void queryClient.invalidateQueries({queryKey:['workspace']});});
    }
    channel.subscribe(); return ()=>{void supabase.removeChannel(channel);};
  },[data.userId,queryClient]);
  async function signOut(){setSigningOut(true);setError('');await queryClient.cancelQueries();queryClient.clear();const result=await supabase.auth.signOut();if(result.error){setError(result.error.message);setSigningOut(false);return;}await navigate({to:'/',replace:true});}
  const agents=data.agents.filter(a=>(tab==='Actifs'?a.status==='active':tab==='En pause'?a.status==='paused':true)&&`${a.name} ${a.role_title} ${a.competencies??''}`.toLowerCase().includes(search.toLowerCase()));
  const values=[data.kpis?.active_agents_count??0,data.kpis?.total_contacts_count??0,data.inbound,data.outbound,data.kpis?.opportunities_count??0,data.kpis?.response_rate_percentage??0];
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="sticky top-0 hidden h-screen lg:block"><Sidebar onCreate={()=>setCreating(true)} unread={data.unread} /></div>
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <Sidebar onClose={() => setOpen(false)} onCreate={()=>{setOpen(false);setCreating(true);}} unread={data.unread} />
          <Button variant="ghost" aria-label="Fermer le menu" className="flex-1 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <header className="mb-8 flex items-center gap-4">
          <Button variant="ghost" aria-label="Ouvrir le menu" className="lg:hidden" onClick={() => setOpen(true)}><Menu /></Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-semibold text-slate-900">{NAV.find(n=>'path' in n&&n.path===`/${section}`)?.label}</h1>
            <p className="text-sm text-slate-500">Bonjour {data.profile?.full_name || data.profile?.email || ""}.</p>
          </div>
          <div className="hidden items-center gap-2 rounded-lg border bg-white px-3 py-2 md:flex">
            <Search className="size-4 text-muted-foreground" /><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher…" className="w-48 text-sm outline-hidden" />
          </div>
          <Button variant="ghost" disabled={signingOut} onClick={signOut}>Déconnexion</Button>
        </header>

        {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
        {section==='tableau-de-bord'&&<section className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {KPIS.map((k,index) => (
            <div key={k.label} className="rounded-xl border bg-white p-4">
              <div className={`mb-3 grid size-9 place-items-center rounded-lg ${k.color}`}><k.icon className="size-4" /></div>
              <p className="text-2xl font-semibold text-slate-900">{values[index]}{k.suffix ?? ""}</p>
              <p className="text-xs text-slate-500">{k.label}</p>
            </div>
          ))}
        </section>}

        {(section==='tableau-de-bord'||section==='agents')&&<section className="mb-8 rounded-xl border bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-900">Mes agents</h2>
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
              {["Tous", "Actifs", "En pause", "Récemment ajoutés"].map((t) => (
                <Button variant="ghost" key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1 text-xs ${tab === t ? "bg-white font-medium shadow-xs" : "text-slate-500"}`}>{t}</Button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(tab === 'Récemment ajoutés' ? agents.slice(0,4) : agents).map(agent=><article key={agent.id} className="min-w-0 rounded-xl border p-4"><Bot className="mb-3 size-6"/><h3 className="font-semibold">{agent.name}</h3><p className="text-sm text-slate-500">{agent.role_title}</p><p className="mt-3 break-words text-xs">{agent.competencies}</p><p className="mt-3 break-all text-xs">{agent.alias}@{agent.domain}</p><p className="mt-2 text-xs">{agent.status === 'active' ? 'Actif' : 'En pause'}</p><AgentActions agent={agent}/></article>)}
            <Button variant="ghost" onClick={()=>setCreating(true)} className="h-auto whitespace-normal flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600">
              <Plus className="size-6" /><span className="text-sm font-medium">Créer un nouvel agent</span>
              <span className="px-6 text-xs">Décrivez sa personnalité, ses compétences et son objectif.</span>
            </Button>
          </div>
        </section>}

        {section==='tableau-de-bord'&&<><section className="mb-8 grid gap-4 lg:grid-cols-3">
          {[
            { t: "Derniers e-mails", i: Mail, e: "Aucun e-mail pour l'instant", x: "Les e-mails reçus par vos agents apparaîtront ici." },
            { t: "Conversations actives", i: MessagesSquare, e: "Aucune conversation", x: "Les échanges en cours avec vos prospects s'afficheront ici." },
            { t: "Activité récente", i: Activity, e: "Aucune activité", x: "Chaque action de vos agents sera tracée ici, avec l'heure et l'explication." },
          ].map((c) => (
            <div key={c.t} className="rounded-xl border bg-white p-5">
              <h3 className="font-semibold text-slate-900">{c.t}</h3>
              {(c.t==='Derniers e-mails'?data.emails:c.t==='Conversations actives'?data.conversations:data.activity).length===0 ? <Empty icon={c.i} title={c.e} text={c.x} /> : <ul className="mt-4 space-y-3">{(c.t==='Derniers e-mails'?data.emails:c.t==='Conversations actives'?data.conversations:data.activity).map(item=><li key={item.id} className="border-b pb-3 text-sm"><p>{'subject' in item?item.subject:item.description}</p><p className="mt-1 text-xs text-slate-500">{utc('last_message_at' in item?item.last_message_at:item.created_at)}</p>{'agent_explanation' in item&&item.agent_explanation&&<p className="mt-1 text-xs">{item.agent_explanation}</p>}</li>)}</ul>}
            </div>
          ))}
        </section>

        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Base de contacts commune</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>{["Nom", "Entreprise", "Email", "Source", "Dernier échange", "Enrichi par", "Statut"].map((h) => <th key={h} className="border-b pb-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>{data.contacts.filter(c=>`${c.name??''} ${c.email} ${c.company??''}`.toLowerCase().includes(search.toLowerCase())).map(c=><tr key={c.id} className="border-b"><td className="py-3">{c.name||'—'}</td><td>{c.company||'—'}</td><td>{c.email}</td><td>{c.source}</td><td>{utc(c.last_contact_at)}</td><td>{data.agents.find(a=>a.id===c.enriched_by_agent_id)?.name||'—'}</td><td>{c.status}</td></tr>)}</tbody>
            </table>
          </div>
          {data.contacts.length===0 && <Empty icon={Users} title="Aucun contact" text="Dès qu'un prospect écrit à l'un de vos agents, sa fiche est créée et enrichie automatiquement." />}
        </section>
        </>}
        {section!=='tableau-de-bord'&&section!=='agents'&&<WorkspacePages key={section} section={section} agents={data.agents} search={search} profile={data.profile}/>}
      </main>
      <CreateAgentDialog open={creating} onOpenChange={setCreating} domain={data.profile?.mailgun_domain??""}/>
    </div>
  );
}
