-- ============================================================
-- Migration  : V015__retrait_facture_pdf
-- Description: Retrait du téléversement de PDF pour les factures (V014) :
--              décision du comité d'utiliser plutôt le lien QuickBooks déjà
--              collé dans invoice_url. Annule entièrement V014.
-- Dépend de  : V014 (factures)
-- Auteur     : GéoMTL
-- Date       : 2026-11-26
-- Rollback   : réappliquer V014__factures.sql pour revenir au PDF téléversé.
-- ============================================================

drop policy if exists "Comité : lecture des factures" on storage.objects;
drop policy if exists "Admin/Editor : téléversement des factures" on storage.objects;
drop policy if exists "Admin/Editor : mise à jour des factures" on storage.objects;
drop policy if exists "Admin : suppression des factures" on storage.objects;

delete from storage.objects where bucket_id = 'factures';
delete from storage.buckets where id = 'factures';

alter table geomtl2027.partners drop column if exists invoice_file_path;
alter table geomtl2027.exhibitors drop column if exists invoice_file_path;
