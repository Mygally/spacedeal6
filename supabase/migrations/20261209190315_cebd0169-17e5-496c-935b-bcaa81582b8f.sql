CREATE UNIQUE INDEX IF NOT EXISTS uniq_mailgun_events_type_msgid
  ON public.mailgun_webhook_events (event_type, mailgun_message_id)
  WHERE mailgun_message_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.ingest_inbound_email_for_agent(
  p_agent_id UUID,
  p_recipient_email TEXT,
  p_sender_email TEXT,
  p_sender_name TEXT,
  p_subject TEXT,
  p_body_plain TEXT,
  p_body_html TEXT,
  p_mailgun_message_id TEXT,
  p_in_reply_to TEXT,
  p_references TEXT,
  p_payload JSONB
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_agent public.agents%ROWTYPE;
  v_contact_id UUID;
  v_conversation_id UUID;
  v_email_id UUID;
  v_event_id UUID;
  v_new BOOLEAN := FALSE;
  v_subject TEXT := COALESCE(NULLIF(trim(p_subject), ''), '(Sans objet)');
BEGIN
  SELECT * INTO v_agent FROM public.agents WHERE id = p_agent_id AND status = 'active';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'agent_inactive');
  END IF;

  INSERT INTO public.mailgun_webhook_events (user_id, agent_id, event_type, recipient, sender, mailgun_message_id, payload)
  VALUES (v_agent.user_id, v_agent.id, 'inbound', p_recipient_email, p_sender_email, p_mailgun_message_id, COALESCE(p_payload, '{}'::jsonb))
  ON CONFLICT (event_type, mailgun_message_id) WHERE mailgun_message_id IS NOT NULL DO NOTHING
  RETURNING id INTO v_event_id;
  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'duplicate', true);
  END IF;

  SELECT id INTO v_contact_id FROM public.contacts
  WHERE user_id = v_agent.user_id AND lower(email) = lower(p_sender_email) LIMIT 1;
  IF FOUND THEN
    UPDATE public.contacts SET last_contact_at = timezone('utc', now()), updated_at = timezone('utc', now()) WHERE id = v_contact_id;
  ELSE
    v_new := TRUE;
    INSERT INTO public.contacts (user_id, email, name, source, status, enriched_by_agent_id)
    VALUES (v_agent.user_id, lower(p_sender_email), COALESCE(NULLIF(trim(p_sender_name), ''), split_part(p_sender_email, '@', 1)), 'Email entrant', 'prospect', v_agent.id)
    RETURNING id INTO v_contact_id;
    INSERT INTO public.activity_logs (user_id, agent_id, contact_id, action, description, agent_explanation)
    VALUES (v_agent.user_id, v_agent.id, v_contact_id, 'contact_created', 'Création automatique de la fiche contact pour ' || p_sender_email,
            'Nouveau contact détecté via un e-mail adressé à ' || v_agent.name || '.');
  END IF;

  IF p_in_reply_to IS NOT NULL THEN
    SELECT conversation_id INTO v_conversation_id FROM public.emails
    WHERE agent_id = v_agent.id AND mailgun_message_id = p_in_reply_to AND conversation_id IS NOT NULL LIMIT 1;
  END IF;
  IF v_conversation_id IS NULL THEN
    SELECT id INTO v_conversation_id FROM public.conversations
    WHERE agent_id = v_agent.id AND contact_id = v_contact_id AND status IN ('open', 'waiting_reply')
    ORDER BY last_message_at DESC LIMIT 1;
  END IF;
  IF v_conversation_id IS NULL THEN
    INSERT INTO public.conversations (user_id, agent_id, contact_id, subject, thread_ref)
    VALUES (v_agent.user_id, v_agent.id, v_contact_id, v_subject, p_mailgun_message_id)
    RETURNING id INTO v_conversation_id;
  ELSE
    UPDATE public.conversations SET status = 'open', last_message_at = timezone('utc', now()), updated_at = timezone('utc', now()) WHERE id = v_conversation_id;
  END IF;

  INSERT INTO public.emails (user_id, agent_id, contact_id, conversation_id, direction, from_address, from_name, to_address, subject,
                             body_plain, body_html, mailgun_message_id, in_reply_to, references_header, status)
  VALUES (v_agent.user_id, v_agent.id, v_contact_id, v_conversation_id, 'inbound', lower(p_sender_email), p_sender_name, p_recipient_email, v_subject,
          p_body_plain, p_body_html, p_mailgun_message_id, p_in_reply_to, p_references, 'received')
  RETURNING id INTO v_email_id;

  INSERT INTO public.activity_logs (user_id, agent_id, contact_id, conversation_id, email_id, action, description, agent_explanation)
  VALUES (v_agent.user_id, v_agent.id, v_contact_id, v_conversation_id, v_email_id, 'email_received',
          'E-mail reçu par ' || v_agent.name || ' de ' || p_sender_email, 'Message reçu dans la boîte dédiée de l''agent. Objet : ' || v_subject);

  RETURN jsonb_build_object('success', true, 'duplicate', false, 'agent_id', v_agent.id, 'user_id', v_agent.user_id,
    'contact_id', v_contact_id, 'conversation_id', v_conversation_id, 'email_id', v_email_id, 'is_new_contact', v_new);
END;
$$;

REVOKE ALL ON FUNCTION public.ingest_inbound_email_for_agent(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_inbound_email_for_agent(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO service_role;