import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/app/Dashboard";

import { dashboardQuery } from "@/lib/dashboard-query";

export const Route = createFileRoute("/_authenticated/tableau-de-bord")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  head: () => ({
    meta: [
      { title: "Tableau de bord — AgentHub" },
      { name: "description", content: "Suivez vos agents IA, vos contacts et leur activité." },
      { property: "og:title", content: "Tableau de bord — AgentHub" },
      { property: "og:description", content: "Suivez vos agents IA, vos contacts et leur activité." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});
