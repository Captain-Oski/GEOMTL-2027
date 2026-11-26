import { createClient } from '@/lib/supabase/server'
import type { Prospect } from '@/lib/supabase/types'

// ─── Mock data (dev sans Supabase) ────────────────────────

export const MOCK_PROSPECTS: Prospect[] = [
  {
    id: 'p1',
    company_name: 'CartoCraft Solutions',
    contact_name: 'Nadia Pelletier',
    contact_email: 'nadia@cartcraft.io',
    contact_phone: null,
    website_url: 'https://cartcraft.io',
    code: 'demo1234',
    status: 'a_contacter',
    year: 2027,
    invited_at: null,
    last_relance_at: null,
    responded_at: null,
    internal_notes: 'Partenaire Bronze en 2025.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    archived_at: null,
  },
  {
    id: 'p2',
    company_name: 'DroneGeo Québec',
    contact_name: 'Julien Côté',
    contact_email: 'julien@dronegeo.qc.ca',
    contact_phone: null,
    website_url: 'https://dronegeo.qc.ca',
    code: 'demo5678',
    status: 'invite',
    year: 2027,
    invited_at: '2026-11-10T00:00:00Z',
    last_relance_at: null,
    responded_at: null,
    internal_notes: 'Exposant en 2025.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-10T00:00:00Z',
    archived_at: null,
  },
]

// ─── Data fetching (Server Components) ────────────────────

export async function getProspects(): Promise<Prospect[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return MOCK_PROSPECTS

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('prospects')
    .select('*')
    .is('archived_at', null)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getProspects]', error.message)
    return []
  }

  return (data ?? []) as Prospect[]
}

export async function getArchivedProspects(): Promise<Prospect[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('prospects')
    .select('*')
    .not('archived_at', 'is', null)
    .order('archived_at', { ascending: false })

  if (error) {
    console.error('[getArchivedProspects]', error.message)
    return []
  }

  return (data ?? []) as Prospect[]
}
