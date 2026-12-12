-- =============================================================================
-- MindCheck — Initial PostgreSQL / Supabase Schema (Aligned with PRD v1.0)
-- Roles: it_admin (ComSec/IT), psychologist (Clinical Validation), ml_engineer
-- Public users: anonymous (no login), dual opt-in consent (UU PDP No. 27/2022)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. CUSTOM ENUM TYPES
-- -----------------------------------------------------------------------------

create type public.user_role as enum (
  'it_admin',
  'psychologist',
  'ml_engineer'
);

create type public.account_status as enum (
  'active',
  'suspended',
  'revoked'
);

create type public.prediction_status as enum (
  'ok',
  'insufficient_input',
  'unsupported_language',
  'unavailable',
  'invalid_request'
);

create type public.review_status as enum (
  'pending',
  'in_review',
  'verified',
  'flagged',
  'rejected_spam'
);

create type public.confidence_level as enum (
  'low',
  'medium',
  'high'
);

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------

-- 2.1 profiles: Expert team accounts managed exclusively by it_admin (ComSec)
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null unique,
  full_name     text not null,
  role          public.user_role not null,
  status        public.account_status not null default 'active',
  division      text not null,
  created_by    uuid references public.profiles (id) on delete set null,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 2.2 model_versions: Artifact registry & DAIC-WOZ drift baselines (FR-16, NFR-07)
create table public.model_versions (
  id                 uuid primary key default gen_random_uuid(),
  version_tag        text not null unique,
  base_model         text not null,
  checkpoint_hash    text not null, -- SHA-256 of model.pt (STRIDE Tampering)
  nv_scaler_hash     text,
  supported_language text not null default 'en',
  task_type          text not null default 'multi_output_regression',
  baseline_mae       numeric(5, 3),
  baseline_avg_words numeric(6, 2),
  is_active          boolean not null default false,
  registered_by      uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now()
);

-- 2.3 question_sets: Versioned interview prompts (FR-03, GET /questions)
create table public.question_sets (
  id          uuid primary key default gen_random_uuid(),
  version_tag text not null unique,
  language    text not null default 'en',
  questions   jsonb not null,
  is_active   boolean not null default false,
  approved_by uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  constraint question_sets_eight_items check (
    jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) = 8
  )
);

-- 2.4 session_telemetry: Minimal non-PII technical logs WITHOUT answers (FR-15, NFR-02)
create table public.session_telemetry (
  id                       uuid primary key default gen_random_uuid(),
  session_code             text not null unique,
  model_version_id         uuid references public.model_versions (id) on delete set null,
  prediction_status        public.prediction_status not null,
  detected_language        text not null default 'unknown',
  consent_screening        boolean not null default false,
  consent_research_storage boolean not null default false,
  safety_flag_triggered    boolean not null default false, -- FR-13
  nv_scaler_loaded         boolean not null default false,
  is_fallback              boolean not null default false,
  inference_latency_ms     integer check (inference_latency_ms is null or inference_latency_ms >= 0),
  created_at               timestamptz not null default now()
);

-- 2.5 screenings: Opt-in anonymous transcripts + AI predictions + drift signals (UU PDP)
create table public.screenings (
  id                   uuid primary key default gen_random_uuid(),
  telemetry_id         uuid not null unique references public.session_telemetry (id) on delete cascade,
  model_version_id     uuid references public.model_versions (id) on delete set null,
  question_set_id      uuid references public.question_sets (id) on delete set null,
  answers              jsonb not null,
  ai_scores            jsonb not null,
  ai_total_score       numeric(4, 2) not null check (ai_total_score >= 0 and ai_total_score <= 24),
  ai_severity          text not null check (
    ai_severity in ('Minimal', 'Mild', 'Moderate', 'Moderately Severe', 'Severe')
  ),
  total_word_count     integer not null default 0 check (total_word_count >= 0),
  avg_answer_words     numeric(6, 2) not null default 0 check (avg_answer_words >= 0),
  filler_count         integer not null default 0 check (filler_count >= 0),
  negative_word_count  integer not null default 0 check (negative_word_count >= 0),
  positive_word_count  integer not null default 0 check (positive_word_count >= 0),
  review_status        public.review_status not null default 'pending',
  retention_expires_at timestamptz not null default (now() + interval '90 days'),
  created_at           timestamptz not null default now(),
  constraint screenings_eight_answers check (
    jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) = 8
  ),
  constraint screenings_eight_scores check (
    jsonb_typeof(ai_scores) = 'array' and jsonb_array_length(ai_scores) = 8
  )
);

-- 2.6 clinical_validations: Psychologist True Labels & clinical review
create table public.clinical_validations (
  id                      uuid primary key default gen_random_uuid(),
  screening_id            uuid not null unique references public.screenings (id) on delete cascade,
  validator_id            uuid not null references public.profiles (id) on delete restrict,
  true_scores             jsonb not null,
  true_total_score        smallint not null check (true_total_score >= 0 and true_total_score <= 24),
  true_severity           text not null check (
    true_severity in ('Minimal', 'Mild', 'Moderate', 'Moderately Severe', 'Severe')
  ),
  confidence_level        public.confidence_level not null default 'medium',
  crisis_flag             boolean not null default false,
  eligible_for_retraining boolean not null default false,
  clinical_notes          text,
  revision_count          integer not null default 1 check (revision_count >= 1),
  validated_at            timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint validations_eight_scores check (
    jsonb_typeof(true_scores) = 'array' and jsonb_array_length(true_scores) = 8
  )
);

-- 2.7 audit_logs: Append-only security & accountability trail WITHOUT answer text (STRIDE)
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  actor_role   text not null,
  action       text not null,
  target_table text not null,
  target_id    text,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. INDEXES (FK columns, frequent filters, and partial indexes)
-- -----------------------------------------------------------------------------

create index idx_profiles_role_status on public.profiles (role, status);
create index idx_profiles_created_by on public.profiles (created_by);

create unique index idx_model_versions_single_active
  on public.model_versions (is_active) where is_active = true;
create index idx_model_versions_registered_by on public.model_versions (registered_by);

create unique index idx_question_sets_single_active_per_lang
  on public.question_sets (language) where is_active = true;
create index idx_question_sets_approved_by on public.question_sets (approved_by);

create index idx_telemetry_created_at on public.session_telemetry (created_at desc);
create index idx_telemetry_model_version on public.session_telemetry (model_version_id);
create index idx_telemetry_status_lang on public.session_telemetry (prediction_status, detected_language);

create index idx_screenings_review_status on public.screenings (review_status, created_at desc);
create index idx_screenings_model_version on public.screenings (model_version_id);
create index idx_screenings_question_set on public.screenings (question_set_id);
create index idx_screenings_retention_expires on public.screenings (retention_expires_at);
create index idx_screenings_pending on public.screenings (created_at desc)
  where review_status in ('pending', 'flagged');

create index idx_validations_validator_id on public.clinical_validations (validator_id);
create index idx_validations_retraining on public.clinical_validations (validated_at desc)
  where eligible_for_retraining = true;

create index idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index idx_audit_logs_actor_id on public.audit_logs (actor_id);
create index idx_audit_logs_action on public.audit_logs (action);

-- -----------------------------------------------------------------------------
-- 4. TRIGGERS & HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.bump_validation_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision_count := old.revision_count + 1;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_validations_revision
  before update on public.clinical_validations
  for each row execute function public.bump_validation_revision();

create or replace function public.sync_screening_status_on_validation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.screenings
  set review_status = case
    when new.crisis_flag then 'flagged'::public.review_status
    else 'verified'::public.review_status
  end
  where id = new.screening_id;
  return new;
end;
$$;

create trigger trg_sync_screening_status
  after insert or update on public.clinical_validations
  for each row execute function public.sync_screening_status_on_validation();

-- Security definer helper for RLS (avoids recursive RLS lookup on profiles)
create or replace function public.current_active_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid())
    and status = 'active'
  limit 1;
$$;

-- -----------------------------------------------------------------------------
-- 5. VIEW: ML DOMAIN & CONCEPT DRIFT MONITORING
-- -----------------------------------------------------------------------------

create or replace view public.ml_drift_monitoring
with (security_invoker = true) as
select
  s.id as screening_id,
  t.session_code,
  s.created_at as screened_at,
  mv.version_tag as model_version,
  mv.supported_language,
  mv.baseline_mae,
  mv.baseline_avg_words,
  t.detected_language,
  (t.detected_language <> mv.supported_language) as language_mismatch,
  t.is_fallback,
  t.nv_scaler_loaded,
  t.inference_latency_ms,
  s.total_word_count,
  s.avg_answer_words,
  s.filler_count,
  s.negative_word_count,
  s.positive_word_count,
  s.ai_scores,
  s.ai_total_score,
  s.ai_severity,
  s.review_status,
  cv.true_scores,
  cv.true_total_score,
  cv.true_severity,
  cv.confidence_level,
  cv.eligible_for_retraining,
  cv.validated_at,
  case
    when cv.true_total_score is not null
    then round((cv.true_total_score - s.ai_total_score)::numeric, 2)
  end as score_diff,
  case
    when cv.true_total_score is not null
    then round(abs(cv.true_total_score - s.ai_total_score)::numeric, 2)
  end as abs_error,
  case
    when cv.true_severity is not null
    then (cv.true_severity = s.ai_severity)
  end as severity_match,
  case
    when cv.true_total_score is not null
    then (abs(cv.true_total_score - s.ai_total_score) >= 5 or cv.true_severity <> s.ai_severity)
    else false
  end as drift_alert
from public.screenings s
join public.session_telemetry t on t.id = s.telemetry_id
left join public.model_versions mv on mv.id = s.model_version_id
left join public.clinical_validations cv on cv.screening_id = s.id;

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.model_versions enable row level security;
alter table public.question_sets enable row level security;
alter table public.session_telemetry enable row level security;
alter table public.screenings enable row level security;
alter table public.clinical_validations enable row level security;
alter table public.audit_logs enable row level security;

-- 6.1 profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or public.current_active_role() = 'it_admin'
  );

create policy "profiles_admin_insert"
  on public.profiles for insert
  to authenticated
  with check (public.current_active_role() = 'it_admin');

create policy "profiles_admin_update"
  on public.profiles for update
  to authenticated
  using (public.current_active_role() = 'it_admin')
  with check (public.current_active_role() = 'it_admin');

-- 6.2 model_versions
create policy "model_versions_select_team"
  on public.model_versions for select
  to authenticated
  using (public.current_active_role() in ('it_admin', 'psychologist', 'ml_engineer'));

create policy "model_versions_ml_insert"
  on public.model_versions for insert
  to authenticated
  with check (public.current_active_role() = 'ml_engineer');

create policy "model_versions_ml_update"
  on public.model_versions for update
  to authenticated
  using (public.current_active_role() = 'ml_engineer')
  with check (public.current_active_role() = 'ml_engineer');

-- 6.3 question_sets
create policy "question_sets_public_active_select"
  on public.question_sets for select
  to anon, authenticated
  using (
    is_active = true
    or public.current_active_role() in ('it_admin', 'psychologist', 'ml_engineer')
  );

create policy "question_sets_psychologist_write"
  on public.question_sets for insert
  to authenticated
  with check (public.current_active_role() = 'psychologist');

create policy "question_sets_psychologist_update"
  on public.question_sets for update
  to authenticated
  using (public.current_active_role() = 'psychologist')
  with check (public.current_active_role() = 'psychologist');

-- 6.4 session_telemetry (IT Admin monitors here without sensitive text)
create policy "telemetry_select_team"
  on public.session_telemetry for select
  to authenticated
  using (public.current_active_role() in ('it_admin', 'psychologist', 'ml_engineer'));

-- 6.5 screenings (Psychologist & ML read; IT Admin can moderate/delete spam)
create policy "screenings_select_psych_ml"
  on public.screenings for select
  to authenticated
  using (public.current_active_role() in ('psychologist', 'ml_engineer'));

create policy "screenings_update_psych"
  on public.screenings for update
  to authenticated
  using (public.current_active_role() = 'psychologist')
  with check (public.current_active_role() = 'psychologist');

create policy "screenings_delete_admin"
  on public.screenings for delete
  to authenticated
  using (public.current_active_role() = 'it_admin');

-- 6.6 clinical_validations (Psychologist CRUD; ML read-only for drift)
create policy "validations_select_psych_ml"
  on public.clinical_validations for select
  to authenticated
  using (public.current_active_role() in ('psychologist', 'ml_engineer'));

create policy "validations_insert_psych"
  on public.clinical_validations for insert
  to authenticated
  with check (
    public.current_active_role() = 'psychologist'
    and validator_id = (select auth.uid())
  );

create policy "validations_update_psych"
  on public.clinical_validations for update
  to authenticated
  using (public.current_active_role() = 'psychologist')
  with check (public.current_active_role() = 'psychologist');

-- 6.7 audit_logs (Append-only; IT Admin reads, authenticated team inserts via server)
create policy "audit_logs_select_admin"
  on public.audit_logs for select
  to authenticated
  using (public.current_active_role() = 'it_admin');

create policy "audit_logs_insert_team"
  on public.audit_logs for insert
  to authenticated
  with check (
    public.current_active_role() in ('it_admin', 'psychologist', 'ml_engineer')
    and actor_id = (select auth.uid())
  );

-- -----------------------------------------------------------------------------
-- 6B. DATA API GRANTS (RLS enforces row-level access)
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on public.question_sets to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.current_active_role() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 7. INITIAL SEED DATA (Active Model Manifest & Question Set v1)
-- -----------------------------------------------------------------------------

insert into public.model_versions (
  version_tag,
  base_model,
  checkpoint_hash,
  supported_language,
  task_type,
  baseline_mae,
  baseline_avg_words,
  is_active
) values (
  'mpnet-daicwoz-v1.0',
  'sentence-transformers/all-mpnet-base-v2',
  'pending-sha256-verification',
  'en',
  'multi_output_regression',
  3.500,
  18.00,
  true
) on conflict (version_tag) do nothing;

insert into public.question_sets (
  version_tag,
  language,
  questions,
  is_active
) values (
  'phq8-interview-v1',
  'en',
  '[
    {"id": 1, "item": "NoInterest", "text": "Let''s start with things you usually enjoy. Lately, have you felt less interested in your hobbies or daily activities? Tell me a bit about how that''s been."},
    {"id": 2, "item": "Depressed", "text": "How has your mood been over the past couple of weeks? Have you been feeling down, depressed, or hopeless? Share whatever has been on your mind."},
    {"id": 3, "item": "Sleep", "text": "Let''s talk about your sleep. Have you had trouble falling asleep, staying asleep, or sleeping much more than usual lately?"},
    {"id": 4, "item": "Tired", "text": "How has your energy level been? Do you often feel tired or drained during a typical day?"},
    {"id": 5, "item": "Appetite", "text": "What about your eating habits? Have you noticed a drop in appetite or found yourself overeating recently?"},
    {"id": 6, "item": "Failure", "text": "How have you been feeling about yourself? Have there been times when you felt like a failure or like you let yourself or your family down?"},
    {"id": 7, "item": "Concentration", "text": "How has your focus and concentration been? For example, do you find it hard to stay focused when reading, studying, or watching something?"},
    {"id": 8, "item": "Psychomotor", "text": "Have you or people around you noticed changes in how you move or speak, like moving much slower than usual, or feeling restless and unable to sit still?"}
  ]'::jsonb,
  true
) on conflict (version_tag) do nothing;
