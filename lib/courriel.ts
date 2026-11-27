import nodemailer from 'nodemailer'
import { URL_SITE } from '@/lib/site'
import { EVENT_CONFIG } from '@/data/config'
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

function echapper(texte: string): string {
  return texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Couleurs de la charte 2027 (docs/identite-visuelle-2027.md) : crème/encre +
// le dégradé signature cyan→sarcelle→vert→lime. Boutons carrés, sans arrondi.
const TEINTE = {
  creme: '#F4F3ED',
  cremeFonce: '#E8E6DD',
  encre: '#141412',
  encreDouce: '#4A4944',
  sarcelle: '#01CDA5',
  sarcelleLisible: '#00A383',
  limeLisible: '#A9B300',
  surligne: '#E3F2EC',
}

// Texte neutre (ni palier ni « partenaire »/« exposant » présumé) : le
// prospect choisit lui-même sa formule dans le formulaire public.
export function texteInvitationProspect(
  prospect: Pick<Prospect, 'company_name' | 'contact_name' | 'code'>
): { subject: string; text: string; html: string } {
  const lien = lienInvitation(prospect.code)
  const salutation = prospect.contact_name ? `Bonjour ${prospect.contact_name},` : 'Bonjour,'
  const salutationEn = prospect.contact_name ? `Hello ${prospect.contact_name},` : 'Hello,'

  const text = [
    salutation,
    '',
    `GÉOMTL revient du 3 au 5 octobre 2027, au Centre de congrès de Saint-Hyacinthe, et nous serions heureux de retrouver ${prospect.company_name} parmi nos partenaires et exposants. L'événement se modernise et se réinvente sur plusieurs plans, tout en gardant ce qui a fait son succès au fil des éditions précédentes.`,
    '',
    'Voici ce qui change pour 2027 :',
    "- Deux fois plus grand : la salle d'exposition double de superficie par rapport à 2025, avec une circulation plus fluide pour les exposants et visiteurs.",
    '- Une nouvelle scène : démos en direct, géohackathon et animations pendant la soirée réseautage, directement dans le salon.',
    "- Un espace café repensé et modernisé : plus grand, pensé comme un vrai lieu de rencontre entre partenaires, exposants et visiteurs.",
    '',
    'Le tout dans le même esprit convivial et professionnel qui fait de GÉOMTL un rendez-vous incontournable pour la communauté géospatiale.',
    '',
    "Les budgets de commandite et d'exposition pour 2027 se décident en ce moment : faites votre demande dès maintenant pour sécuriser votre place avant la fin de l'année.",
    '',
    `Les paliers de commandite et le plan des kiosques sont en ligne : ${lien}`,
    '',
    'Une question avant de vous lancer ? Répondez simplement à ce courriel.',
    '',
    'Au plaisir de vous retrouver,',
    "L'équipe GÉOMTL 2027 — partenariat@geomtl.com",
    '',
    '—',
    '',
    salutationEn,
    '',
    `GÉOMTL returns October 3–5, 2027, in Saint-Hyacinthe, and we'd love to have ${prospect.company_name} back as one of our partners or exhibitors. The event is being modernized and reimagined in several ways, while keeping what has made it a success over the years.`,
    '',
    "Here's what's changing for 2027:",
    '- Twice the size: the exhibition hall doubles compared to 2025, with a smoother flow for exhibitors and visitors.',
    '- A new stage: live demos, a geohackathon and networking-evening events, right on the show floor.',
    '- A redesigned, modernized café space: bigger, built as a real meeting place for partners, exhibitors and visitors.',
    '',
    'All in the same friendly, professional spirit that makes GÉOMTL a must-attend event for the geospatial community.',
    '',
    "2027 sponsorship and exhibitor budgets are being decided right now: submit your request today to secure your spot before year-end.",
    '',
    `Sponsorship tiers and the booth plan are online: ${lien}`,
    '',
    "Questions before you dive in? Just reply to this email.",
    '',
    'Looking forward to it,',
    'The GÉOMTL 2027 team — partenariat@geomtl.com',
  ].join('\n')

  const html = gabaritInvitation({
    salutation,
    salutationEn,
    entreprise: echapper(prospect.company_name),
    lien,
  })

  return { subject: enLigne(`GÉOMTL 2027 : ${prospect.company_name}, soyez des nôtres les 3–5 octobre 2027`), text, html }
}

function bloc(titre: string, texte: string) {
  return `
    <tr>
      <td style="padding:0 0 22px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="4" style="background:${TEINTE.sarcelleLisible};"></td>
            <td style="padding:2px 0 2px 16px;">
              <p style="margin:0 0 4px 0; font-family:Georgia, 'Times New Roman', serif; font-weight:bold; font-size:15px; color:${TEINTE.encre};">${titre}</p>
              <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:22px; color:${TEINTE.encreDouce};">${texte}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
}

function bouton(lien: string, texte: string): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0">
      <tr>
        <td style="background:${TEINTE.encre};">
          <a href="${lien}" style="display:inline-block; padding:14px 28px; font-family:Arial, Helvetica, sans-serif; font-size:13px; font-weight:bold; letter-spacing:1px; text-transform:uppercase; color:${TEINTE.creme}; text-decoration:none;">${texte}</a>
        </td>
      </tr>
    </table>`
}

function gabaritInvitation({
  salutation,
  salutationEn,
  entreprise,
  lien,
}: {
  salutation: string
  salutationEn: string
  entreprise: string
  lien: string
}): string {
  const logoBandeau = `${URL_SITE}/images/brand/logo-courriel-encre.png`

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GÉOMTL 2027</title>
</head>
<body style="margin:0; padding:0; background:${TEINTE.cremeFonce};">
  <div style="display:none; max-height:0; overflow:hidden; opacity:0;">La salle d'exposition double de taille pour 2027 — faites votre demande dès maintenant.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${TEINTE.cremeFonce};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:100%; background:${TEINTE.creme};">

          <tr>
            <td style="background:${TEINTE.encre}; padding:22px 28px;">
              <span style="font-family:Georgia, 'Times New Roman', serif; font-size:20px; font-weight:bold; color:${TEINTE.creme}; letter-spacing:0.5px;">GÉOMTL</span>
              <span style="font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.limeLisible}; letter-spacing:2px; vertical-align:middle; margin-left:6px;">2027</span>
              <div style="font-family:Arial, Helvetica, sans-serif; font-size:12px; color:${TEINTE.cremeFonce}; margin-top:4px;">3–5 octobre 2027 · Centre de congrès de Saint-Hyacinthe</div>
            </td>
          </tr>

          <tr>
            <td style="background:${TEINTE.creme}; padding:28px; text-align:center; border-bottom:1px solid ${TEINTE.cremeFonce};">
              <img src="${logoBandeau}" width="240" alt="GÉOMTL 2027" style="display:block; width:240px; max-width:60%; height:auto; border:0; margin:0 auto;" />
            </td>
          </tr>

          <tr>
            <td style="padding:32px 28px 8px 28px;">
              <p style="margin:0 0 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:${TEINTE.encre};">${salutation}</p>
              <p style="margin:0 0 6px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; font-weight:bold; letter-spacing:1.5px; text-transform:uppercase; color:${TEINTE.sarcelleLisible};">Même esprit, en plus grand</p>
              <h1 style="margin:0 0 16px 0; font-family:Georgia, 'Times New Roman', serif; font-size:24px; line-height:30px; color:${TEINTE.encre};">La salle d'exposition double de taille pour 2027</h1>
              <p style="margin:0 0 24px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:24px; color:${TEINTE.encreDouce};">GÉOMTL revient du 3 au 5 octobre 2027, et nous serions heureux de retrouver <strong style="color:${TEINTE.encre};">${entreprise}</strong> parmi nos partenaires et exposants. L'événement se modernise sur plusieurs plans, tout en gardant ce qui a fait son succès au fil des éditions précédentes.</p>
              <p style="margin:0 0 4px 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; font-weight:bold; color:${TEINTE.encre};">Voici ce qui change pour 2027 :</p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${bloc('Deux fois plus grand', "La salle d'exposition double de superficie par rapport à 2025 : plus de place pour les kiosques et une circulation plus fluide pour les exposants et visiteurs.")}
                ${bloc('Une nouvelle scène', 'Démos en direct, géohackathon et animations pendant la soirée réseautage, directement dans le salon.')}
                ${bloc('Un espace café repensé et modernisé', "Plus grand et entièrement modernisé, pensé comme un vrai lieu de rencontre entre partenaires, exposants et visiteurs.")}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px 20px 28px;">
              <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:13px; line-height:20px; font-style:italic; color:${TEINTE.encreDouce};">Le tout dans le même esprit convivial et professionnel qui fait de GÉOMTL un rendez-vous incontournable pour la communauté géospatiale.</p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px 24px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:${TEINTE.surligne}; border-left:4px solid ${TEINTE.sarcelleLisible}; padding:16px 18px;">
                    <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:21px; font-weight:bold; color:${TEINTE.encre};">Les budgets de commandite et d'exposition pour 2027 se décident en ce moment : faites votre demande dès maintenant pour sécuriser votre place avant la fin de l'année.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:8px 28px 32px 28px;">
              ${bouton(lien, 'Faire ma demande maintenant')}
              <p style="margin:18px 0 0 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.encreDouce};">Une question avant de vous lancer ? Répondez simplement à ce courriel.</p>
            </td>
          </tr>

          <tr><td style="border-top:1px solid ${TEINTE.cremeFonce};"></td></tr>

          <tr>
            <td style="padding:28px 28px 8px 28px;">
              <p style="margin:0 0 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:${TEINTE.encre};">${salutationEn}</p>
              <p style="margin:0 0 6px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; font-weight:bold; letter-spacing:1.5px; text-transform:uppercase; color:${TEINTE.sarcelleLisible};">Same spirit, bigger scale</p>
              <h2 style="margin:0 0 14px 0; font-family:Georgia, 'Times New Roman', serif; font-size:19px; line-height:25px; color:${TEINTE.encre};">The exhibition hall is doubling in size for 2027</h2>
              <p style="margin:0 0 20px 0; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:22px; color:${TEINTE.encreDouce};">GÉOMTL returns October 3–5, 2027, and we'd love to have <strong style="color:${TEINTE.encre};">${entreprise}</strong> back as one of our partners or exhibitors. The event is being modernized in several ways, while keeping what has made it a success over the years.</p>
              <p style="margin:0 0 4px 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; font-weight:bold; color:${TEINTE.encre};">Here's what's changing for 2027:</p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${bloc('Twice the size', 'The exhibition hall doubles in size compared to 2025: more room for booths and a smoother flow for exhibitors and visitors.')}
                ${bloc('A new stage', 'Live demos, a geohackathon and networking-evening events, right on the show floor.')}
                ${bloc('A redesigned, modernized café space', 'Bigger and fully modernized, built as a real meeting place for partners, exhibitors and visitors.')}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px 20px 28px;">
              <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:13px; line-height:20px; font-style:italic; color:${TEINTE.encreDouce};">All in the same friendly, professional spirit that makes GÉOMTL a must-attend event for the geospatial community.</p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px 24px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:${TEINTE.surligne}; border-left:4px solid ${TEINTE.sarcelleLisible}; padding:16px 18px;">
                    <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:13px; line-height:20px; font-weight:bold; color:${TEINTE.encre};">2027 sponsorship and exhibitor budgets are being decided right now: submit your request today to secure your spot before year-end.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:0 28px 32px 28px;">
              ${bouton(lien, 'Submit my request now')}
              <p style="margin:18px 0 0 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.encreDouce};">Questions before you dive in? Just reply to this email.</p>
            </td>
          </tr>

          <tr>
            <td style="background:${TEINTE.encre}; padding:22px 28px;">
              <p style="margin:0 0 6px 0; font-family:Arial, Helvetica, sans-serif; font-size:12px; color:${TEINTE.cremeFonce};">${EVENT_CONFIG.address.fr}</p>
              <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:12px; color:${TEINTE.cremeFonce};">Vous recevez ce courriel parce que ${entreprise} a participé à une édition précédente de GÉOMTL. Pour ne plus en recevoir, répondez simplement « Retirer ».</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// ─── Facture ────────────────────────────────────────────────
// Courriel bilingue (FR puis EN) envoyé depuis la fiche partenaire ou
// exposant, avec un lien vers la facture (QuickBooks ou autre, déjà collé
// dans le champ « URL de la facture » de la fiche). Pas de pièce jointe,
// pas de montant : le lien mène directement à la facture en ligne.

export function texteFacture(entrepriseBrut: string, contactNom: string | null, lien: string): { subject: string; text: string; html: string } {
  const entreprise = echapper(entrepriseBrut)
  const salutation = contactNom ? `Bonjour ${contactNom},` : 'Bonjour,'
  const salutationEn = contactNom ? `Hello ${contactNom},` : 'Hello,'

  const text = [
    salutation,
    '',
    `Voici le lien vers la facture GÉOMTL 2027 pour ${entrepriseBrut} : ${lien}`,
    '',
    'Pour toute question, répondez simplement à ce courriel.',
    '',
    "Merci de votre soutien,",
    "L'équipe GÉOMTL 2027 — partenariat@geomtl.com",
    '',
    '—',
    '',
    salutationEn,
    '',
    `Here is the link to the GÉOMTL 2027 invoice for ${entrepriseBrut}: ${lien}`,
    '',
    'Questions? Just reply to this email.',
    '',
    'Thank you for your support,',
    'The GÉOMTL 2027 team — partenariat@geomtl.com',
  ].join('\n')

  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GÉOMTL 2027</title>
</head>
<body style="margin:0; padding:0; background:${TEINTE.cremeFonce};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${TEINTE.cremeFonce};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:100%; background:${TEINTE.creme};">

          <tr>
            <td style="background:${TEINTE.encre}; padding:22px 28px;">
              <span style="font-family:Georgia, 'Times New Roman', serif; font-size:20px; font-weight:bold; color:${TEINTE.creme}; letter-spacing:0.5px;">GÉOMTL</span>
              <span style="font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.limeLisible}; letter-spacing:2px; vertical-align:middle; margin-left:6px;">2027</span>
            </td>
          </tr>

          <tr>
            <td style="padding:32px 28px;">
              <p style="margin:0 0 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:${TEINTE.encre};">${salutation}</p>
              <p style="margin:0 0 24px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:24px; color:${TEINTE.encreDouce};">Voici le lien vers la facture GÉOMTL 2027 pour <strong style="color:${TEINTE.encre};">${entreprise}</strong>.</p>
              ${bouton(lien, 'Voir la facture')}
              <p style="margin:18px 0 0 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.encreDouce};">Pour toute question, répondez simplement à ce courriel.</p>
            </td>
          </tr>

          <tr><td style="border-top:1px solid ${TEINTE.cremeFonce};"></td></tr>

          <tr>
            <td style="padding:28px 28px 32px 28px;">
              <p style="margin:0 0 18px 0; font-family:Arial, Helvetica, sans-serif; font-size:15px; color:${TEINTE.encre};">${salutationEn}</p>
              <p style="margin:0 0 20px 0; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:22px; color:${TEINTE.encreDouce};">Here is the link to the GÉOMTL 2027 invoice for <strong style="color:${TEINTE.encre};">${entreprise}</strong>.</p>
              ${bouton(lien, 'View invoice')}
              <p style="margin:18px 0 0 0; font-family:Arial, Helvetica, sans-serif; font-size:13px; color:${TEINTE.encreDouce};">Questions? Just reply to this email.</p>
            </td>
          </tr>

          <tr>
            <td style="background:${TEINTE.encre}; padding:22px 28px;">
              <p style="margin:0; font-family:Arial, Helvetica, sans-serif; font-size:12px; color:${TEINTE.cremeFonce};">${EVENT_CONFIG.address.fr}</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { subject: enLigne(`GÉOMTL 2027 : facture — ${entrepriseBrut}`), text, html }
}
