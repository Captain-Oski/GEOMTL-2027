-- ============================================================
-- Migration  : V014__factures
-- Description: Envoi des factures (PDF) par courriel depuis les fiches
--              partenaire et exposant. Colonne de stockage du fichier et
--              bucket Supabase Storage privé « factures ».
-- Dépend de  : V001 (uuid-ossp), V002 (get_my_role), V004 (partners),
--              V005 (exhibitors)
-- Auteur     : GéoMTL
-- Date       : 2026-11-26
-- Rollback   : voir section ROLLBACK en bas
--
-- Notes :
--   - invoice_file_path est distinct de invoice_url (lien externe collé à
--     la main, inchangé) : c'est le chemin de l'objet dans le bucket,
--     utilisé pour joindre le PDF au courriel ou le retélécharger.
--   - Bucket privé : ce sont des documents financiers, contrairement à un
--     futur bucket logos qui serait public. Aucune politique pour anon.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- COLONNES
-- ────────────────────────────────────────────────────────────
alter table geomtl2027.partners
  add column if not exists invoice_file_path text;
alter table geomtl2027.exhibitors
  add column if not exists invoice_file_path text;

-- ────────────────────────────────────────────────────────────
-- BUCKET STORAGE
-- ────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('factures', 'factures', false)
on conflict (id) do nothing;

-- ────────────────────────────────────────────────────────────
-- RLS SUR storage.objects, POUR CE BUCKET SEULEMENT
-- ────────────────────────────────────────────────────────────
create policy "Comité : lecture des factures"
  on storage.objects for select to authenticated
  using (bucket_id = 'factures' and geomtl2027.get_my_role() is not null);

create policy "Admin/Editor : téléversement des factures"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'factures' and geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin/Editor : mise à jour des factures"
  on storage.objects for update to authenticated
  using (bucket_id = 'factures' and geomtl2027.get_my_role() in ('admin', 'editor'))
  with check (bucket_id = 'factures' and geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin : suppression des factures"
  on storage.objects for delete to authenticated
  using (bucket_id = 'factures' and geomtl2027.get_my_role() = 'admin');

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop policy if exists "Comité : lecture des factures" on storage.objects;
-- drop policy if exists "Admin/Editor : téléversement des factures" on storage.objects;
-- drop policy if exists "Admin/Editor : mise à jour des factures" on storage.objects;
-- drop policy if exists "Admin : suppression des factures" on storage.objects;
-- delete from storage.buckets where id = 'factures';
-- alter table geomtl2027.partners drop column if exists invoice_file_path;
-- alter table geomtl2027.exhibitors drop column if exists invoice_file_path;
