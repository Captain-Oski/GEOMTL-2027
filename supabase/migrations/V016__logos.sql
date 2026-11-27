-- ============================================================
-- Migration  : V016__logos
-- Description: Bucket Supabase Storage public pour les logos des
--              partenaires et exposants, téléversés depuis leur fiche.
-- Dépend de  : V001 (uuid-ossp), V002 (get_my_role), V004 (partners),
--              V005 (exhibitors)
-- Auteur     : GéoMTL
-- Date       : 2026-11-27
-- Rollback   : voir section ROLLBACK en bas
--
-- Notes :
--   - Aucune nouvelle colonne : le logo téléversé remplit directement le
--     champ logo_url déjà existant (URL publique de l'objet), comme s'il
--     avait été collé à la main.
--   - Bucket public (contrairement à « factures ») : les logos doivent être
--     affichables sur le site public sans authentification.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- BUCKET STORAGE
-- ────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

-- ────────────────────────────────────────────────────────────
-- RLS SUR storage.objects, POUR CE BUCKET SEULEMENT
-- ────────────────────────────────────────────────────────────
create policy "Comité : lecture des logos"
  on storage.objects for select to authenticated
  using (bucket_id = 'logos' and geomtl2027.get_my_role() is not null);

create policy "Admin/Editor : téléversement des logos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin/Editor : mise à jour des logos"
  on storage.objects for update to authenticated
  using (bucket_id = 'logos' and geomtl2027.get_my_role() in ('admin', 'editor'))
  with check (bucket_id = 'logos' and geomtl2027.get_my_role() in ('admin', 'editor'));

create policy "Admin : suppression des logos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and geomtl2027.get_my_role() = 'admin');

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop policy if exists "Comité : lecture des logos" on storage.objects;
-- drop policy if exists "Admin/Editor : téléversement des logos" on storage.objects;
-- drop policy if exists "Admin/Editor : mise à jour des logos" on storage.objects;
-- drop policy if exists "Admin : suppression des logos" on storage.objects;
-- delete from storage.objects where bucket_id = 'logos';
-- delete from storage.buckets where id = 'logos';
