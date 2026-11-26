import nodemailer from 'nodemailer'
import { URL_SITE } from '@/lib/site'
import type { Prospect } from '@/lib/supabase/types'

// Transport Gmail partagé : le site se connecte au compte info@ avec un mot
// de passe d'application et envoie en tant que partenariat@, un alias déclaré
// dans Gmail (« Envoyer des e-mails en tant que »). Utilisé par la route des
// demandes de kiosques et par les invitations de prospection.

export function transporteurGmail() {
  const user = process.env.GMAIL_UTILISATEUR
  const pass = process.env.GMAIL_MOT_DE_PASSE
  if (!user || !pass) return null
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  })
}

// Un nom d'organisation peut aller dans le sujet : aucun saut de ligne dans un en-tête
export const enLigne = (texte: string) => texte.replace(/[\r\n]+/g, ' ').trim()

export const EXPEDITEUR_PAR_DEFAUT = 'GÉOMTL 2027 <partenariat@geomtl.com>'

// ─── Invitation de prospection ──────────────────────────────
// Courriel bilingue (FR puis EN), texte brut, envoyé depuis l'onglet
// Prospection. Renvoie le visiteur vers le formulaire public avec son code de
// suivi : si l'entreprise fait une demande, elle se relie automatiquement à
// sa fiche de prospect (voir app/api/demandes-kiosques/route.ts).

export function lienInvitation(code: string): string {
  return `${URL_SITE}/devenir-partenaire?ref=${encodeURIComponent(code)}`
}

// Texte neutre (ni palier ni « partenaire »/« exposant » présumé) : le
// prospect choisit lui-même sa formule dans le formulaire public.
export function texteInvitationProspect(
  prospect: Pick<Prospect, 'company_name' | 'contact_name' | 'code'>
): { subject: string; text: string } {
  const lien = lienInvitation(prospect.code)
  const salutation = prospect.contact_name ? `Bonjour ${prospect.contact_name},` : 'Bonjour,'
  const salutationEn = prospect.contact_name ? `Hello ${prospect.contact_name},` : 'Hello,'

  return {
    subject: enLigne(`GÉOMTL 2027 : ${prospect.company_name}, soyez des nôtres les 3–5 octobre 2027`),
    text: [
      salutation,
      '',
      `GÉOMTL revient les 3 au 5 octobre 2027, au Centre de congrès de Saint-Hyacinthe, et nous serions heureux de retrouver ${prospect.company_name} parmi nos partenaires et exposants.`,
      '',
      `Les paliers de commandite et le plan des kiosques pour 2027 sont en ligne : ${lien}`,
      '',
      "Si ça vous intéresse d'en discuter, répondez simplement à ce courriel.",
      '',
      'Au plaisir de vous retrouver,',
      "L'équipe GÉOMTL 2027 — partenariat@geomtl.com",
      '',
      '—',
      '',
      salutationEn,
      '',
      `GÉOMTL returns October 3–5, 2027, in Saint-Hyacinthe, and we'd love to have ${prospect.company_name} back as one of our partners or exhibitors.`,
      '',
      `Sponsorship tiers and the booth plan are online: ${lien}`,
      '',
      "Just reply to this email if you're interested.",
      '',
      'Looking forward to it,',
      'The GÉOMTL 2027 team — partenariat@geomtl.com',
    ].join('\n'),
  }
}
