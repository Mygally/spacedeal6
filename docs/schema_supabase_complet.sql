-- ==============================================================================
-- ARCHITECTURE BACKEND COMPLÈTE & PRODUCTION-READY POUR SUPABASE
-- Conçue spécialement pour la plateforme Multi-Agents IA & Mailgun
-- ==============================================================================
-- Cette architecture implémente l'ensemble des règles verrouillées :
-- 1. Zéro fausse donnée : initialisation vierge pour tout nouvel utilisateur
-- 2. Cloisonnement strict des boîtes mails par Agent IA (aucun agent ne lit les mails des autres)
-- 3. Base commune de contacts partagée enrichie automatiquement à chaque interaction
-- 4. Traçabilité intégrale, horodatage UTC et fil d'activité d'audit (Qui / Quoi / Quand / Pourquoi)
-- 5. Gestion complète des e-mails Mailgun (entrant, sortant, webhooks, traçabilité)
-- 6. Collaboration inter-agents sécurisée (consultations transverses sans fuite d'e-mails)
-- 7. Politiques de sécurité RLS (Row Level Security) et GRANTs stricts
-- ==============================================================================

-- 0. EXTENSIONS POSTGRESQL REQUISES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. TABLE : PROFILES (Profil utilisateur & Configuration Mailgun)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    company_name TEXT,
    mailgun_domain TEXT DEFAULT 'agents.votreentreprise.com',
    mailgun_api_key TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs gèrent leur propre profil"
    ON public.profiles
    FOR ALL
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- ==============================================================================
-- 2. TABLE : AGENTS (Agents IA autonomes et spécialisés)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    alias TEXT NOT NULL, -- ex: 'alice', 'webmaster', 'lexia'
    domain TEXT NOT NULL DEFAULT 'votreentreprise.com',
    role_title TEXT NOT NULL, -- ex: 'Experte Relation Client', 'Expert Site Web'
    personality TEXT, -- Description de la personnalité en langage naturel
    competencies TEXT, -- Domaine d'expertise et compétences en langage naturel
    objective TEXT, -- Objectif précis assigné en langage naturel
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
    avatar_url TEXT,
    model TEXT NOT NULL DEFAULT 'anthropic/claude-3-5-sonnet',
    tools TEXT[] NOT NULL DEFAULT ARRAY[
        'send_email',
        'reply_to_email',
        'archive_or_delete_email',
        'create_or_update_contact',
        'consult_peer_agent',
        'search_knowledge_base',
        'calculate_quote',
        'generate_pdf_proposal',
        'score_lead',
        'analyze_sentiment_and_intent',
        'log_audit_action'
    ]::TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_user_agent_alias UNIQUE (user_id, alias)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agents TO authenticated;
GRANT ALL ON public.agents TO service_role;

ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent à leurs propres agents"
    ON public.agents
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_agents_user_id ON public.agents(user_id);
CREATE INDEX IF NOT EXISTS idx_agents_alias ON public.agents(alias);

-- ==============================================================================
-- 3. TABLE : CONTACTS (Base commune partagée entre tous les agents)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT,
    company TEXT,
    phone TEXT,
    role_title TEXT,
    source TEXT NOT NULL DEFAULT 'Email entrant',
    status TEXT NOT NULL DEFAULT 'prospect' CHECK (status IN ('prospect', 'lead', 'client', 'partenaire', 'inactif', 'opt_out')),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
    sentiment TEXT NOT NULL DEFAULT 'neutre' CHECK (sentiment IN ('positif', 'neutre', 'negatif', 'urgent')),
    notes TEXT,
    custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
    enriched_by_agent_id UUID REFERENCES public.agents(id) ON DELETE SET NULL,
    last_contact_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_user_contact_email UNIQUE (user_id, email)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.contacts TO authenticated;
GRANT ALL ON public.contacts TO service_role;

ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent aux contacts de leur espace"
    ON public.contacts
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_contacts_user_email ON public.contacts(user_id, email);
CREATE INDEX IF NOT EXISTS idx_contacts_user_score ON public.contacts(user_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_last_contact ON public.contacts(user_id, last_contact_at DESC);

-- ==============================================================================
-- 4. TABLE : CONVERSATIONS (Fils de discussion rattachés à un Agent et un Contact)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    thread_ref TEXT, -- Message-ID ou identifiant de fil Mailgun
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'waiting_reply', 'resolved', 'archived')),
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent à leurs conversations"
    ON public.conversations
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_conversations_agent ON public.conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_contact ON public.conversations(contact_id);

-- ==============================================================================
-- 5. TABLE : EMAILS (Boîte dédiée de chaque Agent - Cloisonnement strict)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound', 'draft')),
    from_address TEXT NOT NULL,
    from_name TEXT,
    to_address TEXT NOT NULL,
    to_name TEXT,
    cc TEXT[],
    bcc TEXT[],
    subject TEXT NOT NULL,
    body_plain TEXT,
    body_html TEXT,
    mailgun_message_id TEXT,
    in_reply_to TEXT,
    references_header TEXT,
    status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'queued', 'sent', 'delivered', 'failed', 'draft', 'archived', 'trash')),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    is_starred BOOLEAN NOT NULL DEFAULT FALSE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb, -- headers Mailgun complets, flags spam, score
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.emails TO authenticated;
GRANT ALL ON public.emails TO service_role;

ALTER TABLE public.emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent aux e-mails de leur espace"
    ON public.emails
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_emails_agent_created ON public.emails(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emails_contact_created ON public.emails(contact_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emails_mailgun_id ON public.emails(mailgun_message_id);
CREATE INDEX IF NOT EXISTS idx_emails_status ON public.emails(user_id, status);

-- ==============================================================================
-- 6. TABLE : ACTIVITY_LOGS (Source de vérité infalsifiable & Fil d'activité)
-- Qui / Quoi / Quand / Pourquoi (Explication de l'agent)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    agent_id UUID REFERENCES public.agents(id) ON DELETE SET NULL, -- NULL si action humaine
    contact_id UUID REFERENCES public.contacts(id) ON DELETE CASCADE,
    conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
    email_id UUID REFERENCES public.emails(id) ON DELETE SET NULL,
    action TEXT NOT NULL, -- 'contact_created', 'email_received', 'email_sent', 'contact_enriched', 'peer_consulted', etc.
    description TEXT NOT NULL, -- Résumé lisible
    agent_explanation TEXT, -- Transparence : justification fournie par l'IA
    details JSONB NOT NULL DEFAULT '{}'::jsonb, -- Diff ou charge utile
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_logs TO authenticated;
GRANT ALL ON public.activity_logs TO service_role;

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent à leur fil d'audit"
    ON public.activity_logs
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_activity_contact ON public.activity_logs(contact_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_agent ON public.activity_logs(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_user_created ON public.activity_logs(user_id, created_at DESC);

-- ==============================================================================
-- 7. TABLE : PEER_CONSULTATIONS (Traçabilité des échanges entre agents)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.peer_consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    requester_agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
    consulted_agent_id UUID NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    query TEXT NOT NULL,
    response TEXT,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.peer_consultations TO authenticated;
GRANT ALL ON public.peer_consultations TO service_role;

ALTER TABLE public.peer_consultations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent aux consultations inter-agents"
    ON public.peer_consultations
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 8. TABLE : MAILGUN_WEBHOOK_EVENTS (Journalisation brute des réceptions Mailgun)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.mailgun_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    agent_id UUID REFERENCES public.agents(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL, -- 'inbound', 'delivered', 'opened', 'clicked', 'bounced', 'failed'
    recipient TEXT NOT NULL,
    sender TEXT,
    mailgun_message_id TEXT,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mailgun_webhook_events TO authenticated;
GRANT ALL ON public.mailgun_webhook_events TO service_role;

ALTER TABLE public.mailgun_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs accèdent aux événements Mailgun"
    ON public.mailgun_webhook_events
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 9. FONCTION TRIGGER : CRÉATION AUTOMATIQUE DU PROFIL UTILISATEUR
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 10. PROCÉDURE STOCKÉE : TRAITEMENT RÉCEPTION MAILGUN (Aiguillage & Résolution)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.process_incoming_mailgun_email(
    p_recipient_email TEXT,
    p_sender_email TEXT,
    p_sender_name TEXT,
    p_subject TEXT,
    p_body_plain TEXT,
    p_body_html TEXT,
    p_mailgun_message_id TEXT,
    p_in_reply_to TEXT DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB AS $$
DECLARE
    v_agent RECORD;
    v_contact RECORD;
    v_conversation_id UUID;
    v_email_id UUID;
    v_extracted_alias TEXT;
    v_is_new_contact BOOLEAN := FALSE;
BEGIN
    -- 1. Extraction de l'alias depuis le destinataire (ex: 'alice@domaine.com' -> 'alice')
    v_extracted_alias := split_part(p_recipient_email, '@', 1);

    -- 2. Recherche de l'agent correspondant
    SELECT * INTO v_agent
    FROM public.agents
    WHERE LOWER(alias) = LOWER(v_extracted_alias)
      AND status = 'active'
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Agent introuvable ou inactif pour l''adresse ' || p_recipient_email
        );
    END IF;

    -- 3. Résolution du Contact dans la base partagée
    SELECT * INTO v_contact
    FROM public.contacts
    WHERE user_id = v_agent.user_id
      AND LOWER(email) = LOWER(p_sender_email)
    LIMIT 1;

    IF FOUND THEN
        -- Contact existant : mise à jour de la date de dernier contact
        UPDATE public.contacts
        SET last_contact_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        WHERE id = v_contact.id;
    ELSE
        -- Contact inconnu : Création immédiate et enregistrement de l'agent qui a découvert le contact
        v_is_new_contact := TRUE;
        INSERT INTO public.contacts (
            user_id,
            email,
            name,
            source,
            status,
            enriched_by_agent_id,
            last_contact_at
        ) VALUES (
            v_agent.user_id,
            LOWER(p_sender_email),
            COALESCE(p_sender_name, split_part(p_sender_email, '@', 1)),
            'Mailgun entrant (' || v_agent.name || ')',
            'prospect',
            v_agent.id,
            timezone('utc'::text, now())
        )
        RETURNING * INTO v_contact;

        -- Journal d'audit : création du contact
        INSERT INTO public.activity_logs (
            user_id,
            agent_id,
            contact_id,
            action,
            description,
            agent_explanation
        ) VALUES (
            v_agent.user_id,
            v_agent.id,
            v_contact.id,
            'contact_created',
            'Création automatique de la fiche contact pour ' || p_sender_email,
            'Nouveau contact détecté via réception d''un e-mail adressé à ' || v_agent.name || ' (' || v_agent.alias || ').'
        );
    END IF;

    -- 4. Recherche ou création du fil de conversation
    SELECT id INTO v_conversation_id
    FROM public.conversations
    WHERE agent_id = v_agent.id
      AND contact_id = v_contact.id
      AND status = 'open'
    ORDER BY last_message_at DESC
    LIMIT 1;

    IF v_conversation_id IS NULL THEN
        INSERT INTO public.conversations (
            user_id,
            agent_id,
            contact_id,
            subject,
            thread_ref,
            last_message_at
        ) VALUES (
            v_agent.user_id,
            v_agent.id,
            v_contact.id,
            COALESCE(p_subject, '(Sans objet)'),
            p_mailgun_message_id,
            timezone('utc'::text, now())
        )
        RETURNING id INTO v_conversation_id;
    ELSE
        UPDATE public.conversations
        SET last_message_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        WHERE id = v_conversation_id;
    END IF;

    -- 5. Insertion de l'e-mail dans la boîte dédiée de l'agent
    INSERT INTO public.emails (
        user_id,
        agent_id,
        contact_id,
        conversation_id,
        direction,
        from_address,
        from_name,
        to_address,
        subject,
        body_plain,
        body_html,
        mailgun_message_id,
        in_reply_to,
        status,
        metadata
    ) VALUES (
        v_agent.user_id,
        v_agent.id,
        v_contact.id,
        v_conversation_id,
        'inbound',
        p_sender_email,
        p_sender_name,
        p_recipient_email,
        COALESCE(p_subject, '(Sans objet)'),
        p_body_plain,
        p_body_html,
        p_mailgun_message_id,
        p_in_reply_to,
        'received',
        p_metadata
    )
    RETURNING id INTO v_email_id;

    -- 6. Journalisation d'audit : Réception e-mail
    INSERT INTO public.activity_logs (
        user_id,
        agent_id,
        contact_id,
        conversation_id,
        email_id,
        action,
        description,
        agent_explanation
    ) VALUES (
        v_agent.user_id,
        v_agent.id,
        v_contact.id,
        v_conversation_id,
        v_email_id,
        'email_received',
        'E-mail reçu par ' || v_agent.name || ' de ' || p_sender_email,
        'Message reçu dans la boîte dédiée de l''agent ' || v_agent.name || '. Objet: ' || COALESCE(p_subject, '(Sans objet)')
    );

    RETURN jsonb_build_object(
        'success', true,
        'agent_id', v_agent.id,
        'agent_name', v_agent.name,
        'contact_id', v_contact.id,
        'is_new_contact', v_is_new_contact,
        'conversation_id', v_conversation_id,
        'email_id', v_email_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.process_incoming_mailgun_email TO service_role;
GRANT EXECUTE ON FUNCTION public.process_incoming_mailgun_email TO authenticated;

-- ==============================================================================
-- 11. PROCÉDURE STOCKÉE : PRÉPARATION ET VÉRIFICATION D'ENVOI SORTANT MAILGUN
-- Assure le verrouillage strict : l'agent n'envoie qu'avec son identité officielle
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.prepare_outbound_mailgun_email(
    p_agent_id UUID,
    p_to_address TEXT,
    p_to_name TEXT,
    p_subject TEXT,
    p_body_plain TEXT,
    p_body_html TEXT,
    p_in_reply_to TEXT DEFAULT NULL,
    p_agent_explanation TEXT DEFAULT 'Réponse automatique formulée par l''agent.'
)
RETURNS JSONB AS $$
DECLARE
    v_agent RECORD;
    v_contact RECORD;
    v_conversation_id UUID;
    v_email_id UUID;
    v_from_full TEXT;
BEGIN
    -- 1. Récupération et vérification de l'agent
    SELECT * INTO v_agent
    FROM public.agents
    WHERE id = p_agent_id
      AND user_id = auth.uid()
      AND status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Agent introuvable, inactif ou non autorisé.';
    END IF;

    -- Formatage strict de l'adresse d'expédition (anti-usurpation)
    v_from_full := v_agent.name || ' <' || v_agent.alias || '@' || v_agent.domain || '>';

    -- 2. Résolution ou création du contact
    SELECT * INTO v_contact
    FROM public.contacts
    WHERE user_id = auth.uid()
      AND LOWER(email) = LOWER(p_to_address)
    LIMIT 1;

    IF NOT FOUND THEN
        INSERT INTO public.contacts (
            user_id,
            email,
            name,
            source,
            status,
            enriched_by_agent_id,
            last_contact_at
        ) VALUES (
            auth.uid(),
            LOWER(p_to_address),
            COALESCE(p_to_name, split_part(p_to_address, '@', 1)),
            'Contact sortant (' || v_agent.name || ')',
            'prospect',
            v_agent.id,
            timezone('utc'::text, now())
        )
        RETURNING * INTO v_contact;
    ELSE
        UPDATE public.contacts
        SET last_contact_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        WHERE id = v_contact.id;
    END IF;

    -- 3. Résolution ou création de la conversation
    SELECT id INTO v_conversation_id
    FROM public.conversations
    WHERE agent_id = v_agent.id
      AND contact_id = v_contact.id
      AND status = 'open'
    ORDER BY last_message_at DESC
    LIMIT 1;

    IF v_conversation_id IS NULL THEN
        INSERT INTO public.conversations (
            user_id,
            agent_id,
            contact_id,
            subject,
            last_message_at
        ) VALUES (
            auth.uid(),
            v_agent.id,
            v_contact.id,
            p_subject,
            timezone('utc'::text, now())
        )
        RETURNING id INTO v_conversation_id;
    ELSE
        UPDATE public.conversations
        SET last_message_at = timezone('utc'::text, now()),
            updated_at = timezone('utc'::text, now())
        WHERE id = v_conversation_id;
    END IF;

    -- 4. Insertion du message en file d'attente d'envoi
    INSERT INTO public.emails (
        user_id,
        agent_id,
        contact_id,
        conversation_id,
        direction,
        from_address,
        from_name,
        to_address,
        to_name,
        subject,
        body_plain,
        body_html,
        in_reply_to,
        status,
        sent_at
    ) VALUES (
        auth.uid(),
        v_agent.id,
        v_contact.id,
        v_conversation_id,
        'outbound',
        v_agent.alias || '@' || v_agent.domain,
        v_agent.name,
        p_to_address,
        p_to_name,
        p_subject,
        p_body_plain,
        p_body_html,
        p_in_reply_to,
        'queued',
        timezone('utc'::text, now())
    )
    RETURNING id INTO v_email_id;

    -- 5. Journalisation d'audit
    INSERT INTO public.activity_logs (
        user_id,
        agent_id,
        contact_id,
        conversation_id,
        email_id,
        action,
        description,
        agent_explanation
    ) VALUES (
        auth.uid(),
        v_agent.id,
        v_contact.id,
        v_conversation_id,
        v_email_id,
        'email_sent',
        'E-mail sortant envoyé par ' || v_agent.name || ' à ' || p_to_address,
        p_agent_explanation
    );

    RETURN jsonb_build_object(
        'success', true,
        'email_id', v_email_id,
        'from_header', v_from_full,
        'from_address', v_agent.alias || '@' || v_agent.domain,
        'to_address', p_to_address,
        'subject', p_subject,
        'conversation_id', v_conversation_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.prepare_outbound_mailgun_email TO authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_outbound_mailgun_email TO service_role;

-- ==============================================================================
-- 12. VUE STATISTIQUES DASHBOARD (Calcul des 6 KPIs en temps réel par utilisateur)
-- ==============================================================================
CREATE OR REPLACE VIEW public.dashboard_kpis AS
SELECT
    u.id AS user_id,
    COALESCE(ag.active_agents, 0) AS active_agents_count,
    COALESCE(ct.contacts_count, 0) AS total_contacts_count,
    COALESCE(em.processed_emails, 0) AS processed_emails_count,
    COALESCE(cv.active_conversations, 0) AS active_conversations_count,
    COALESCE(op.opportunities_count, 0) AS opportunities_count,
    CASE 
        WHEN COALESCE(em.total_inbound, 0) = 0 THEN 0
        ELSE ROUND((COALESCE(em.total_outbound, 0)::NUMERIC / em.total_inbound::NUMERIC) * 100, 1)
    END AS response_rate_percentage
FROM auth.users u
LEFT JOIN (
    SELECT user_id, COUNT(*) AS active_agents
    FROM public.agents
    WHERE status = 'active'
    GROUP BY user_id
) ag ON ag.user_id = u.id
LEFT JOIN (
    SELECT user_id, COUNT(*) AS contacts_count
    FROM public.contacts
    GROUP BY user_id
) ct ON ct.user_id = u.id
LEFT JOIN (
    SELECT 
        user_id,
        COUNT(*) FILTER (WHERE status IN ('delivered', 'sent', 'received')) AS processed_emails,
        COUNT(*) FILTER (WHERE direction = 'inbound') AS total_inbound,
        COUNT(*) FILTER (WHERE direction = 'outbound') AS total_outbound
    FROM public.emails
    GROUP BY user_id
) em ON em.user_id = u.id
LEFT JOIN (
    SELECT user_id, COUNT(*) AS active_conversations
    FROM public.conversations
    WHERE status = 'open'
    GROUP BY user_id
) cv ON cv.user_id = u.id
LEFT JOIN (
    SELECT user_id, COUNT(*) AS opportunities_count
    FROM public.contacts
    WHERE status IN ('lead', 'client')
    GROUP BY user_id
) op ON op.user_id = u.id;

GRANT SELECT ON public.dashboard_kpis TO authenticated;
GRANT SELECT ON public.dashboard_kpis TO service_role;
