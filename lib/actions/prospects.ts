'use server'

import { randomBytes } from 'crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigerAdmin, exigerEditeur } from '@/lib/auth/droits'
import { transporteurGmail, texteInvitationProspect, EXPEDITEUR_PAR_DEFAUT } from '@/lib/courriel'
import type { Prospect, ProspectStatus } from '@/lib/supabase/types'

// Actions de l'onglet Prospection. Comme pour les demandes de kiosque, une
// invitation ou une relance n'écrit jamais dans partners/exhibitors : la
// fiche n'existe que si le comité « Accepte » la demande déposée par le
// prospect (onglet Demandes, lib/actions/kiosques.ts).

const MOCK_MSG = 'Supabase non configuré - modifications non persistées en mode mock.'

type Resultat = { error?: string }

function rafraichir() {
  revalidatePath('/admin/organisations')
}

function genererCode(): string {
  return randomBytes(6).toString('base64url')
}

// ─── CRUD ─────────────────────────────────────────────────

export interface DonneesProspect {
  company_name: string
  contact_name?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  website_url?: string | null
  internal_notes?: string | null
}

export async function creerProspect(donnees: DonneesProspect): Promise<Resultat & { id?: string }> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }

  const check = await exigerEditeur()
  if (check.error) return check

  const nom = donnees.company_name.trim()
  if (!nom) return { error: "Le nom de l'entreprise est obligatoire." }

  const supabase = await createClient()
  const valeurs = {
    company_name: nom,
    contact_name: donnees.contact_name?.trim() || null,
    contact_email: donnees.contact_email?.trim().toLowerCase() || null,
    contact_phone: donnees.contact_phone?.trim() || null,
    website_url: donnees.website_url?.trim() || null,
    internal_notes: donnees.internal_notes?.trim() || null,
  }

  // Code unique : quelques essais suffisent largement (espace de 2^48 codes)
  for (let essai = 0; essai < 5; essai++) {
    const { data, error } = await supabase
      .from('prospects')
      .insert({ ...valeurs, code: genererCode() })
      .select('id')
      .single()
    if (!error) {
      rafraichir()
      return { id: data.id }
    }
    if (error.code !== '23505') return { error: error.message }
  }
  return { error: "Impossible de générer un code de suivi unique : réessayez." }
}

export async function archiverProspect(id: string): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerEditeur()
  if (check.error) return check

  const supabase = await createClient()
  const { error } = await supabase.from('prospects').update({ archived_at: new Date().toISOString() }).eq('id', id)
  if (error) return { error: error.message }
  rafraichir()
  return {}
}

export async function restaurerProspect(id: string): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerEditeur()
  if (check.error) return check

  const supabase = await createClient()
  const { error } = await supabase.from('prospects').update({ archived_at: null }).eq('id', id)
  if (error) return { error: error.message }
  rafraichir()
  return {}
}

export async function supprimerProspect(id: string): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerAdmin()
  if (check.error) return check

  const supabase = await createClient()
  const { data, error } = await supabase.from('prospects').delete().eq('id', id).select('id')
  if (error) return { error: error.message }
  if (!data?.length) return { error: 'Fiche introuvable : rien n\'a été supprimé.' }
  rafraichir()
  return {}
}

const STATUTS_MANUELS: ProspectStatus[] = ['a_contacter', 'decline', 'sans_suite']

export async function marquerStatutProspect(id: string, status: ProspectStatus): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerEditeur()
  if (check.error) return check
  if (!STATUTS_MANUELS.includes(status)) return { error: 'Statut invalide.' }

  const supabase = await createClient()
  const { error } = await supabase.from('prospects').update({ status }).eq('id', id)
  if (error) return { error: error.message }
  rafraichir()
  return {}
}

// ─── Import groupé ──────────────────────────────────────────
// Une ligne par entreprise : « Nom ; Contact ; Courriel ; Site ; Notes »
// (seul le nom est obligatoire). Les entreprises déjà présentes dans
// partners, exhibitors ou prospects (nom identique, comparaison insensible à
// la casse, fiches actives seulement) sont ignorées pour éviter les doublons.

export interface ResultatImport extends Resultat {
  ajoutes?: number
  ignores?: string[]
}

export async function importerProspects(lignes: string[]): Promise<ResultatImport> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerEditeur()
  if (check.error) return check

  const supabase = await createClient()
  const [{ data: partenaires }, { data: exposants }, { data: prospectsExistants }] = await Promise.all([
    supabase.from('partners').select('company_name').is('archived_at', null),
    supabase.from('exhibitors').select('company_name').is('archived_at', null),
    supabase.from('prospects').select('company_name').is('archived_at', null),
  ])
  const dejaConnus = new Set(
    [...(partenaires ?? []), ...(exposants ?? []), ...(prospectsExistants ?? [])].map((l) => l.company_name.trim().toLowerCase())
  )

  const ignores: string[] = []
  const aInserer: { company_name: string; contact_name: string | null; contact_email: string | null; website_url: string | null; internal_notes: string | null; code: string }[] = []
  const vusCetteFois = new Set<string>()

  for (const ligne of lignes) {
    const [nom, contact, courriel, site, notes] = ligne.split(';').map((v) => v?.trim() || '')
    if (!nom) continue
    const cle = nom.toLowerCase()
    if (dejaConnus.has(cle) || vusCetteFois.has(cle)) {
      ignores.push(nom)
      continue
    }
    vusCetteFois.add(cle)
    aInserer.push({
      company_name: nom,
      contact_name: contact || null,
      contact_email: courriel ? courriel.toLowerCase() : null,
      website_url: site || null,
      internal_notes: notes || null,
      code: genererCode(),
    })
  }

  if (aInserer.length === 0) return { ajoutes: 0, ignores }

  const { data, error } = await supabase.from('prospects').insert(aInserer).select('id')
  if (error) return { error: error.message }
  rafraichir()
  return { ajoutes: data?.length ?? 0, ignores }
}

// ─── Invitations ─────────────────────────────────────────────

export async function envoyerInvitation(id: string): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: MOCK_MSG }
  const check = await exigerEditeur()
  if (check.error) return check

  const smtp = transporteurGmail()
  if (!smtp) return { error: "GMAIL_UTILISATEUR ou GMAIL_MOT_DE_PASSE absent : aucun courriel ne peut partir." }

  const supabase = await createClient()
  const { data: prospect, error: erreurLecture } = await supabase
    .from('prospects')
    .select('*')
    .eq('id', id)
    .single()
  if (erreurLecture || !prospect) return { error: erreurLecture?.message ?? 'Prospect introuvable.' }
  if (!prospect.contact_email) return { error: 'Aucun courriel de contact sur cette fiche.' }

  const { subject, text, html } = texteInvitationProspect(prospect as Prospect)
  try {
    await smtp.sendMail({
      from: process.env.COURRIEL_EXPEDITEUR || EXPEDITEUR_PAR_DEFAUT,
      to: prospect.contact_email,
      replyTo: 'partenariat@geomtl.com',
      subject,
      text,
      html,
    })
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Échec de l'envoi du courriel." }
  }

  const premierEnvoi = prospect.status === 'a_contacter'
  const maintenant = new Date().toISOString()
  const { error } = await supabase
    .from('prospects')
    .update(
      premierEnvoi
        ? { status: 'invite', invited_at: maintenant }
        : { status: 'relance', last_relance_at: maintenant }
    )
    .eq('id', id)
  if (error) return { error: error.message }

  rafraichir()
  return {}
}

export async function envoyerInvitationsEnLot(ids: string[]): Promise<{ envoyes: number; echecs: { id: string; error: string }[] }> {
  const resultats = await Promise.allSettled(ids.map(async (id) => ({ id, resultat: await envoyerInvitation(id) })))
  const echecs: { id: string; error: string }[] = []
  let envoyes = 0
  for (const r of resultats) {
    if (r.status === 'fulfilled' && !r.value.resultat.error) envoyes++
    else if (r.status === 'fulfilled') echecs.push({ id: r.value.id, error: r.value.resultat.error! })
    else echecs.push({ id: 'inconnu', error: String(r.reason) })
  }
  return { envoyes, echecs }
}
