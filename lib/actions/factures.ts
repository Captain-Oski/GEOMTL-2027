'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigerEditeur } from '@/lib/auth/droits'
import { transporteurGmail, texteFacture, EXPEDITEUR_PAR_DEFAUT } from '@/lib/courriel'

// Envoi de la facture par courriel depuis la fiche partenaire ou exposant,
// avec un lien vers la facture (QuickBooks ou autre) déjà collé dans le
// champ « URL de la facture » de la fiche. Un seul module pour les deux
// tables : la logique est identique, seul le nom de la table change.

type Table = 'partners' | 'exhibitors'
type Resultat = { error?: string }

export async function envoyerFacture(table: Table, id: string): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: 'Supabase non configuré.' }

  const check = await exigerEditeur()
  if (check.error) return check

  const smtp = transporteurGmail()
  if (!smtp) return { error: "GMAIL_UTILISATEUR ou GMAIL_MOT_DE_PASSE absent : aucun courriel ne peut partir." }

  const supabase = await createClient()
  const { data: fiche, error: erreurLecture } = await supabase
    .from(table)
    .select('company_name, primary_contact_name, primary_contact_email, invoice_url')
    .eq('id', id)
    .single()
  if (erreurLecture || !fiche) return { error: erreurLecture?.message ?? 'Fiche introuvable.' }
  if (!fiche.primary_contact_email) return { error: 'Aucun courriel du responsable de la facturation sur cette fiche.' }
  if (!fiche.invoice_url) return { error: "Aucune URL de facture sur cette fiche : collez le lien QuickBooks d'abord." }

  // Copie au membre du comité connecté, pour qu'il garde une trace dans sa propre boîte
  const { data: profil } = await supabase.from('profiles').select('email').eq('id', check.userId).single()

  const { subject, text, html } = texteFacture(fiche.company_name, fiche.primary_contact_name, fiche.invoice_url)
  try {
    await smtp.sendMail({
      from: process.env.COURRIEL_EXPEDITEUR || EXPEDITEUR_PAR_DEFAUT,
      to: fiche.primary_contact_email,
      cc: profil?.email || undefined,
      replyTo: 'partenariat@geomtl.com',
      subject,
      text,
      html,
    })
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Échec de l'envoi du courriel." }
  }

  const { error: erreurMaj } = await supabase
    .from(table)
    .update({ invoice_sent_date: new Date().toISOString().slice(0, 10) })
    .eq('id', id)
  if (erreurMaj) return { error: erreurMaj.message }

  revalidatePath('/admin/organisations')
  if (table === 'partners') revalidatePath(`/admin/partners/${id}/edit`)
  else revalidatePath(`/admin/exhibitors/${id}/edit`)
  return {}
}
