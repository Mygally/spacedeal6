# PLAN COMPLET — Plateforme d'Agents IA Experts (source de vérité pour toute IA qui reprend le projet)

> À LIRE EN ENTIER avant toute modification. Tout ce qui est ici a été **validé et verrouillé** par le propriétaire.
> Visuel de référence exact de l'outil (après connexion) : `docs/visuel-reference-dashboard.png`
> Script SQL backend complet (déjà exécuté par le propriétaire dans SON Supabase) : `docs/schema_supabase_complet.sql`
> Mémoire détaillée : `/mnt/project/memory/` (index.md + design/, architecture/, features/).
> Langue de l'interface : **français**.

## 0. L'outil en une phrase
Une plateforme SaaS où l'utilisateur crée (bouton « + ») des **agents IA experts** configurés en langage naturel (personnalité, compétences, objectif). Chaque agent a **sa propre boîte mail Mailgun** (alias unique), discute avec des prospects, enrichit une **base de contacts commune**, peut **consulter ses pairs**, et **chaque action est tracée** (qui / quoi / quand / pourquoi).

## 1. Règles NON NÉGOCIABLES
1. **Zéro donnée fictive** : nouveau compte = tableau de bord vide (compteurs à 0, empty states soignés). Seules les actions réelles alimentent l'outil, en temps réel.
2. **Auth directe** : page de connexion/inscription e-mail + mot de passe, **sans confirmation d'e-mail**, **sans Google**. Aucune page de l'outil n'est accessible sans être connecté.
3. **Backend = Supabase EXTERNE du propriétaire** (connecteur Supabase de Lovable). Ne PAS activer Lovable Cloud. Le schéma est dans `docs/schema_supabase_complet.sql` ; ne pas le recréer autrement.
4. **Cloisonnement strict des boîtes mail** : un agent ne lit QUE ses e-mails, n'envoie QUE depuis son alias et son nom (le `from` est forcé côté serveur). Le contexte IA d'un agent est filtré par `agent_id`.
5. **Immutabilité inter-agents** : aucun agent ne crée/modifie/supprime un autre agent. Seul l'humain administre. Mais chaque agent voit en temps réel l'**annuaire** (nom, alias, spécialité, compétences, statut) et peut solliciter un pair (`consult_peer_agent`) sans exposer sa boîte privée.
6. **Résolution CRM à chaque e-mail reçu** : chercher l'adresse de l'expéditeur dans la base commune → existe : charger le contexte et poursuivre ; n'existe pas : créer la fiche + enrichir au maximum (signature, contenu). E-mails complets privés à l'agent ; métadonnées/synthèses partagées.
7. **Traçabilité intégrale** : chaque action (agent ou humain) = événement d'audit immuable horodaté (UTC) dans `activity_logs` ; fil d'activité sur chaque fiche contact (Qui / Quoi / Quand / Pourquoi = explication de l'agent).
8. **Visuel** : reproduire exactement `docs/visuel-reference-dashboard.png`.
9. IA via **Lovable AI Gateway** (`@lovable.dev/ai-gateway`), clé jamais côté navigateur.

## 2. Visuel (après connexion)
- **Sidebar sombre `#0D1226`** : logo + slogan « Des agents qui travaillent pour vous » ; menu : Tableau de bord, Agents IA, Contacts, Boîte de réception (badge = non lus réels), Conversations, Base de connaissances, Journaux d'activités, Paramètres ; bouton « + Créer un agent ».
- **En-tête** : salutation, recherche, utilisateur connecté.
- **6 KPI** : Agents actifs, Contacts, Mails reçus, Mails envoyés, Opportunités, Taux de réponse (tous à 0 au départ).
- **Mes agents** : onglets Tous / Actifs / En pause / Récemment ajoutés, tri, cartes agent (nom, rôle, tags compétences, alias e-mail, stats) + tuile pointillée « Créer un nouvel agent ».
- **Triptyque** : Derniers e-mails / Conversations actives / Activité récente.
- **Base de contacts commune** (tableau) : Nom, Entreprise, Email, Source, Dernier échange, Enrichi par, Statut.
- Responsive (mobile : sidebar en tiroir).

## 3. Création d'agent (bouton « + »)
Fenêtre guidée : nom, rôle/spécialité, personnalité (texte libre), compétences (texte libre + tags), objectif précis (texte libre), alias e-mail (unique, sur le domaine Mailgun), modèle IA, outils activés (cases), mode d'envoi (brouillon à valider / autonome). Statut actif/en pause. Édition et suppression par l'humain uniquement (tracées).

## 4. Catalogue d'outils (activables par agent)
1. Messagerie : `send_email`, `reply_to_email`, `draft_email`, `archive_or_delete_email`, `schedule_followup`
2. CRM : `get_contact_profile`, `create_or_update_contact`, `enrich_contact`, `update_deal_stage`
3. Collaboration : `consult_peer_agent`, `transfer_prospect`
4. Connaissance : `search_knowledge_base`, `search_web`
5. Contrôle & traçabilité : `log_audit_action`, `request_human_intervention`
6. Devis : `calculate_quote` (calcul strict, pas d'hallucination), `generate_pdf_proposal`
7. Scoring : `score_lead` (0–100), `analyze_sentiment_and_intent`

## 5. Mailgun
- Sous-domaine dédié (ex. `agents.entreprise.com`), DNS MX/SPF/DKIM chez Mailgun ; alias par agent.
- **Entrant** : route catch-all → webhook `src/routes/api/public/mailgun/inbound.ts` ; vérif signature HMAC (`MAILGUN_WEBHOOK_SIGNING_KEY`), anti-rejeu (`mailgun_webhook_events`), destinataire → `agent_id`, stockage `emails`, résolution contact, log d'audit, puis traitement IA de l'agent.
- **Sortant** : server function, `from = "{agent.name} <{alias}@domaine>"` forcé, en-têtes `Message-ID`, `In-Reply-To`, `References`. Secrets : `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `MAILGUN_REGION`.

## 6. Données (voir SQL)
`profiles`, `agents`, `contacts`, `conversations`, `emails`, `activity_logs`, `peer_consultations`, `mailgun_webhook_events` — RLS par utilisateur propriétaire (`user_id`).

## 7. Ordre de construction & avancement
Cocher `[x]` dès qu'une étape est réellement faite dans le code.

- [x] Plan, mémoire, visuel de référence et SQL déposés dans le projet
- [x] Coquille visuelle : sidebar, en-tête, 6 KPI, Mes agents, triptyque, tableau contacts — avec empty states (sans backend, valeurs à 0)
- [x] Page de connexion / inscription (interface uniquement)
- [x] **Connexion du Supabase externe** dans le projet — client Supabase et types générés
- [x] Auth réelle (signUp / signIn, gestion du cas confirmation encore activée), garde des pages, déconnexion
- [x] Lecture des vraies données (KPI, agents, e-mails, conversations, activité, contacts) + temps réel
- [x] Création d’agent (fenêtre « + », outils, mode d’envoi) avec log d’audit atomique
- [x] Édition / pause / suppression d'agent (fenêtre « + ») avec log d'audit
- [ ] Pages : Agents IA, Contacts (+ fiche contact avec fil d'activité), Boîte de réception par agent, Conversations, Journaux, Paramètres
- [x] Boîte mail par agent : lire, répondre, envoyer, archiver, supprimer
- [x] Mailgun sortant (secrets requis : MAILGUN_API_KEY, MAILGUN_DOMAIN, MAILGUN_REGION)
- [x] Webhook entrant HMAC
- [x] Moteur IA de l'agent (Lovable AI Gateway) + outils + résolution/enrichissement contact
- [x] Consultation inter-agents (`peer_consultations`) avec limite d'échanges
- [ ] Base de connaissances (RAG), devis, scoring

## Détail du lot navigation
- [x] Pages Agents, Contacts et fiche avec audit, boîte de réception par agent en lecture, conversations et journal paginés.
- [x] Paramètres en consultation, état des clés sans exposer leurs valeurs.
- [x] Commandes de messagerie : bascule autonome/brouillon par agent, e-mail de test depuis la boîte.
- [ ] Modification des autres paramètres du profil.
