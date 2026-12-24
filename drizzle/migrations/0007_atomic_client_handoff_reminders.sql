ALTER TABLE public.call_reminders ADD COLUMN IF NOT EXISTS assigned_operator text CHECK (assigned_operator IN ('Aivaras','Paulina'));
CREATE INDEX IF NOT EXISTS call_reminders_handoff_idx ON public.call_reminders (submission_id, assigned_operator, completed) WHERE assigned_operator IS NOT NULL;
CREATE POLICY "Approved staff can view handoff reminders" ON public.call_reminders FOR SELECT TO authenticated USING (assigned_operator IS NOT NULL AND (public.is_approved() OR public.is_admin()));
CREATE POLICY "Approved staff can complete handoff reminders" ON public.call_reminders FOR UPDATE TO authenticated USING (assigned_operator IS NOT NULL AND (public.is_approved() OR public.is_admin())) WITH CHECK (assigned_operator IS NOT NULL AND (public.is_approved() OR public.is_admin()));
CREATE OR REPLACE FUNCTION public.handoff_client(p_submission_id uuid, p_recipient text, p_operator text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE v_notes text; v_due timestamp; v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_approved() THEN RAISE EXCEPTION 'Approved staff required' USING ERRCODE='42501'; END IF;
  IF p_recipient IS NULL OR p_recipient NOT IN ('Aivaras','Paulina') OR p_operator IS NULL OR p_operator NOT IN ('Aivaras','Paulina') THEN RAISE EXCEPTION 'Invalid operator' USING ERRCODE='22023'; END IF;
  SELECT id INTO v_id FROM public.contact_submissions WHERE id=p_submission_id AND deleted_at IS NULL FOR UPDATE;
  IF v_id IS NULL THEN RAISE EXCEPTION 'Client unavailable' USING ERRCODE='22023'; END IF;
  UPDATE public.contact_submissions SET assigned_to=p_recipient, next_action='Perskambinti – kolegai neatsiliepė' WHERE id=v_id;
  INSERT INTO public.submission_comments(submission_id,user_id,comment) VALUES(v_id,auth.uid(),'[' || p_operator || '] Neatsiliepė – prašau perskambinti. Perduota: ' || p_recipient || '.');
  v_notes := '[' || p_recipient || '] Perskambinti – perduota kolegos';
  v_due := (now() AT TIME ZONE 'Europe/Vilnius') + interval '30 minutes';
  IF NOT EXISTS(SELECT 1 FROM public.call_reminders WHERE submission_id=v_id AND assigned_operator=p_recipient AND completed=false) THEN
    INSERT INTO public.call_reminders(submission_id,user_id,assigned_operator,call_date,call_time,notes) VALUES(v_id,auth.uid(),p_recipient,v_due::date,v_due::time,v_notes);
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.handoff_client(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.handoff_client(uuid,text,text) TO authenticated;