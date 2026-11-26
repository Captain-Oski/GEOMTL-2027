'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigerEditeur } from '@/lib/auth/droits'
import { transporteurGmail, texteFacture, EXPEDITEUR_PAR_DEFAUT } from '@/lib/courriel'

// Envoi des factures PDF (déjà faites ailleurs) par courriel depuis la fiche
// partenaire ou exposant. Un seul module pour les deux tables : la logique
// (téléversement, courriel, pièce jointe) est identique, seul le nom de la
// table change. Le PDF est joint réellement au courriel ; il reste aussi
// dans le bucket privé « factures » (migration V014) pour un retélécharger
// ou un renvoi sans avoir à le choisir de nouveau.

type Table = 'partners' | 'exhibitors'
type Resultat = { error?: string }

const TAILLE_MAX = 10 * 1024 * 1024 // 10 Mo

function cheminFacture(table: Table, id: string): string {
  return `${table}/${id}.pdf`
}

export async function envoyerFacture(table: Table, id: string, donnees: FormData): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: 'Supabase non configuré.' }

  const check = await exigerEditeur()
  if (check.error) return check

  const smtp = transporteurGmail()
  if (!smtp) return { error: "GMAIL_UTILISATEUR ou GMAIL_MOT_DE_PASSE absent : aucun courriel ne peut partir." }

  const supabase = await createClient()
  const { data: fiche, error: erreurLecture } = await supabase
    .from(table)
    .select('company_name, primary_contact_name, primary_contact_email, invoice_file_path')
    .eq('id', id)
    .single()
  if (erreurLecture || !fiche) return { error: erreurLecture?.message ?? 'Fiche introuvable.' }
  if (!fiche.primary_contact_email) return { error: 'Aucun courriel du responsable de la facturation sur cette fiche.' }

  const chemin = cheminFacture(table, id)
  const fichier = donnees.get('fichier')
  let pdf: Buffer

  if (fichier instanceof File && fichier.size > 0) {
    if (fichier.type !== 'application/pdf') return { error: 'Le fichier doit être un PDF.' }
    if (fichier.size > TAILLE_MAX) return { error: 'Le fichier dépasse 10 Mo.' }
    pdf = Buffer.from(await fichier.arrayBuffer())

    const { error: erreurUpload } = await supabase.storage
      .from('factures')
      .upload(chemin, pdf, { contentType: 'application/pdf', upsert: true })
    if (erreurUpload) return { error: erreurUpload.message }
  } else {
    if (!fiche.invoice_file_path) return { error: 'Aucune facture déjà téléversée à renvoyer : choisissez un fichier PDF.' }
    const { data: existant, error: erreurTelechargement } = await supabase.storage.from('factures').download(chemin)
    if (erreurTelechargement || !existant) return { error: erreurTelechargement?.message ?? 'Facture introuvable dans le stockage.' }
    pdf = Buffer.from(await existant.arrayBuffer())
  }

  // Copie au membre du comité connecté, pour qu'il garde une trace dans sa propre boîte
  const { data: profil } = await supabase.from('profiles').select('email').eq('id', check.userId).single()

  const { subject, text, html } = texteFacture(fiche.company_name, fiche.primary_contact_name)
  try {
    await smtp.sendMail({
      from: process.env.COURRIEL_EXPEDITEUR || EXPEDITEUR_PAR_DEFAUT,
      to: fiche.primary_contact_email,
      cc: profil?.email || undefined,
      replyTo: 'partenariat@geomtl.com',
      subject,
      text,
      html,
      attachments: [{ filename: 'facture-geomtl-2027.pdf', content: pdf, contentType: 'application/pdf' }],
    })
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Échec de l'envoi du courriel." }
  }

  const { error: erreurMaj } = await supabase
    .from(table)
    .update({ invoice_sent_date: new Date().toISOString().slice(0, 10), invoice_file_path: chemin })
    .eq('id', id)
  if (erreurMaj) return { error: erreurMaj.message }

  revalidatePath('/admin/organisations')
  if (table === 'partners') revalidatePath(`/admin/partners/${id}/edit`)
  else revalidatePath(`/admin/exhibitors/${id}/edit`)
  return {}
}

export async function obtenirLienFacture(table: Table, id: string): Promise<{ url?: string; error?: string }> {
  const check = await exigerEditeur()
  if (check.error) return check

  const supabase = await createClient()
  const { data, error } = await supabase.storage.from('factures').createSignedUrl(cheminFacture(table, id), 300)
  if (error || !data) return { error: error?.message ?? 'Facture introuvable.' }
  return { url: data.signedUrl }
}
