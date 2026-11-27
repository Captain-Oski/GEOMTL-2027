'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigerEditeur } from '@/lib/auth/droits'

// Téléversement du logo d'un partenaire ou d'un exposant dans le bucket
// public « logos ». Remplit logo_url avec l'URL publique de l'objet, comme
// s'il avait été collé à la main. Un seul module pour les deux tables.

type Table = 'partners' | 'exhibitors'
type Resultat = { url?: string; error?: string }

const TAILLE_MAX = 2 * 1024 * 1024 // 2 Mo
const TYPES_ACCEPTES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
}

export async function televerserLogo(table: Table, id: string, donnees: FormData): Promise<Resultat> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: 'Supabase non configuré.' }

  const check = await exigerEditeur()
  if (check.error) return { error: check.error }

  const fichier = donnees.get('fichier')
  if (!(fichier instanceof File) || fichier.size === 0) return { error: 'Aucun fichier sélectionné.' }
  if (!TYPES_ACCEPTES.includes(fichier.type)) return { error: 'Format accepté : PNG, JPEG, WebP ou SVG.' }
  if (fichier.size > TAILLE_MAX) return { error: 'Le fichier dépasse 2 Mo.' }

  const supabase = await createClient()
  const extension = EXTENSIONS[fichier.type]
  const chemin = `${table}/${id}-${Date.now()}.${extension}`

  const { error: erreurUpload } = await supabase.storage
    .from('logos')
    .upload(chemin, fichier, { contentType: fichier.type, upsert: true })
  if (erreurUpload) return { error: erreurUpload.message }

  const { data: urlPublique } = supabase.storage.from('logos').getPublicUrl(chemin)

  const { error: erreurMaj } = await supabase
    .from(table)
    .update({ logo_url: urlPublique.publicUrl, logo_received: true })
    .eq('id', id)
  if (erreurMaj) return { error: erreurMaj.message }

  revalidatePath('/admin/organisations')
  if (table === 'partners') revalidatePath(`/admin/partners/${id}/edit`)
  else revalidatePath(`/admin/exhibitors/${id}/edit`)

  return { url: urlPublique.publicUrl }
}
