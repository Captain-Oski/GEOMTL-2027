'use client'

import { useRef, useState } from 'react'
import { televerserLogo } from '@/lib/actions/logos'

// Bloc « Logo » des fiches partenaire et exposant (section ② Visibilité
// publique), sous le champ « URL du logo ». Téléverse un fichier dans le
// bucket public « logos » et remplit logo_url automatiquement. Indépendant
// du formulaire principal : l'envoi est immédiat, sans attendre
// « Enregistrer les modifications ». Visible en édition seulement.

export function BlocLogo({
  table,
  id,
  logoUrl,
  peutModifier,
  onTeleverse,
}: {
  table: 'partners' | 'exhibitors'
  id: string
  logoUrl: string | null
  peutModifier: boolean
  onTeleverse: (url: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState<{ type: 'erreur' | 'info'; texte: string } | null>(null)

  async function surChoix(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0]
    if (!fichier) return
    setEnvoi(true)
    setMessage(null)
    const donnees = new FormData()
    donnees.set('fichier', fichier)
    const res = await televerserLogo(table, id, donnees)
    setEnvoi(false)
    if (res.error) {
      setMessage({ type: 'erreur', texte: res.error })
    } else if (res.url) {
      setMessage({ type: 'info', texte: 'Logo téléversé.' })
      onTeleverse(res.url)
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  if (!peutModifier) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-10 w-10 rounded bg-white object-contain p-1" />
        )}
        <label className="cursor-pointer rounded-lg bg-gray-800 border border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-gray-700">
          {envoi ? 'Téléversement…' : logoUrl ? 'Remplacer le logo' : 'Téléverser un logo'}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={surChoix}
            disabled={envoi}
            className="hidden"
          />
        </label>
      </div>
      <p className="text-xs text-gray-500">PNG, JPEG, WebP ou SVG, 2 Mo maximum.</p>
      {message && (
        <p className={`text-xs ${message.type === 'erreur' ? 'text-red-400' : 'text-emerald-400'}`}>{message.texte}</p>
      )}
    </div>
  )
}
