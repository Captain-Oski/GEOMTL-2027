-- ============================================================
-- Migration  : V013__prospects
-- Description: Liste de prospection (anciens partenaires/exposants à
--              recontacter), séparée de partners/exhibitors, et lien
--              facultatif entre une demande du site et le prospect
--              d'origine (code de suivi dans le lien d'invitation).
-- Dépend de  : V001 (uuid-ossp, set_updated_at), V002 (get_my_role),
--              V007 (demandes_kiosques)
-- Auteur     : GéoMTL
-- Date       : 2026-11-26
-- Rollback   : voir section ROLLBACK en bas
--
-- Notes :
--   - prospects n'est jamais visible du public (comme demandes_kiosques).
--   - Pas de colonne demande_id sur prospects : pour savoir si un prospect
--     a répondu, on consulte demandes_kiosques.prospect_id. Une seule
--     source de vérité.
--   - Une invitation ou une relance n'écrit jamais dans partners/exhibitors :
--     la fiche n'existe que si le comité « Accepte » la demande déposée,
--     exactement comme pour une demande du plan des kiosques.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- PROSPECTS
-- ────────────────────────────────────────────────────────────
create table if not exists geomtl2027.prospects (
  id              uuid        primary key default uuid_generate_v4(),

  company_name    text        not null check (char_length(company_name) between 2 and 150),
  contact_name    text,
  contact_email   text,
  contact_phone   text,
  website_url     text,

  -- Code de suivi inséré dans le lien d'invitation (?ref=...)
  code            text        not null unique,

  status          text        not null default 'a_contacter'
    check (status in ('a_contacter', 'invite', 'relance', 'repondu', 'decline', 'sans_suite')),
  year            integer     not null default 2027,

  invited_at      timestamptz,
  last_relance_at timestamptz,
  responded_at    timestamptz,
  internal_notes  text,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  archived_at     timestamptz
);

create index if not exists prospects_status_idx on geomtl2027.prospects (status, created_at desc);

drop trigger if exists prospects_updated_at on geomtl2027.prospects;
create trigger prospects_updated_at
  before update on geomtl2027.prospects
  for each row execute function geomtl2027.set_updated_at();

alter table geomtl2027.prospects enable row level security;

create policy "Comité : lecture des prospects"
  on geomtl2027.prospects for select to authenticated
  using (geomtl2027.get_my_role() is not null);

create policy "Admin/Editor : création et modification des prospects"
  on geomtl2027.prospects for insert to authenticated
  with check (geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin/Editor : mise à jour des prospects"
  on geomtl2027.prospects for update to authenticated
  using (geomtl2027.get_my_role() in ('admin', 'editor'))
  with check (geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin : suppression des prospects"
  on geomtl2027.prospects for delete to authenticated
  using (geomtl2027.get_my_role() = 'admin');

-- Le public n'a jamais aucun droit sur cette table.
revoke all on geomtl2027.prospects from anon;

-- ────────────────────────────────────────────────────────────
-- LIEN DEMANDE ↔ PROSPECT
-- ────────────────────────────────────────────────────────────
alter table geomtl2027.demandes_kiosques
  add column if not exists prospect_id uuid references geomtl2027.prospects(id) on delete set null;

create index if not exists demandes_kiosques_prospect_idx
  on geomtl2027.demandes_kiosques (prospect_id);

-- ============================================================
-- ROLLBACK
-- ============================================================
-- alter table geomtl2027.demandes_kiosques drop column if exists prospect_id;
-- drop table if exists geomtl2027.prospects cascade;
