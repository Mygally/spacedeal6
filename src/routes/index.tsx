import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Bot } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Connexion — AgentHub" },
      { name: "description", content: "Créez des agents IA experts avec leur propre boîte mail." },
      { property: "og:title", content: "Connexion — AgentHub" },
      { property: "og:description", content: "Créez des agents IA experts avec leur propre boîte mail." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: "/tableau-de-bord", replace: true }); }); }, [navigate]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: String(fields.get("full_name") ?? "").trim() }, emailRedirectTo: window.location.origin } });
      if (result.error) throw result.error;
      if (result.data.session) await navigate({ to: "/tableau-de-bord", replace: true });
      else setMessage("Consultez votre boîte e-mail pour confirmer votre compte. La confirmation est encore activée dans Supabase.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Connexion impossible. Réessayez."); }
    finally { setBusy(false); }
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-[#0D1226] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-indigo-500"><Bot className="size-5" /></div>
          <span className="text-lg font-semibold">AgentHub</span>
        </div>
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Des agents qui travaillent pour vous.</h1>
          <p className="mt-4 max-w-md text-slate-400">Créez des agents IA experts, chacun avec sa boîte mail, qui échangent avec vos prospects et enrichissent votre base de contacts — chaque action tracée.</p>
        </div>
        <p className="text-xs text-slate-500">Traçabilité intégrale · Boîtes mail cloisonnées</p>
      </div>
      <div className="flex items-center justify-center bg-slate-50 p-6">
        <form
          onSubmit={submit}
          className="w-full max-w-sm rounded-2xl border bg-white p-8 shadow-sm"
        >
          <h2 className="text-2xl font-semibold text-slate-900">{mode === "login" ? "Connexion" : "Créer un compte"}</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">{mode === "login" ? "Accédez à vos agents." : "Accès immédiat, sans confirmation par e-mail."}</p>
          {mode === "signup" && (
            <label className="mb-4 block text-sm">Nom complet<input name="full_name" autoComplete="name" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          )}
          <label className="mb-4 block text-sm">E-mail<input name="email" autoComplete="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <label className="mb-6 block text-sm">Mot de passe<input name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" required minLength={6} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          {message && <p role="alert" className="mb-4 text-sm text-destructive">{message}</p>}
          <Button disabled={busy} className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500">
            {busy ? "Veuillez patienter…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </Button>
          <Button variant="ghost" type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 w-full text-sm text-indigo-600">
            {mode === "login" ? "Pas encore de compte ? Créer un compte" : "Déjà un compte ? Se connecter"}
          </Button>
        </form>
      </div>
    </div>
  );
}
