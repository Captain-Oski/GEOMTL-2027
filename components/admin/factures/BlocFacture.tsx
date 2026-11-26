'use client'

import { useRef, useState } from 'react'
import { envoyerFacture, obtenirLienFacture } from '@/lib/actions/factures'

// Bloc « Facture » des fiches partenaire et exposant (section ④). Indépendant
// du formulaire principal : le PDF est téléversé et envoyé par courriel tout
// de suite, sans attendre « Enregistrer les modifications ». Visible en
// édition seulement (il faut une fiche déjà créée).

export function BlocFacture({
  table,
  id,
  invoiceSentDate,
  invoiceFilePath,
  peutModifier,
}: {
  table: 'partners' | 'exhibitors'
  id: string
  invoiceSentDate: string | null
  invoiceFilePath: string | null
  peutModifier: boolean
}) {
  const fichierRef = useRef<HTMLInputElement>(null)
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState<{ type: 'erreur' | 'info'; texte: string } | null>(null)
  const dejaEnvoyee = Boolean(invoiceFilePath)

  async function envoyer() {
    setEnvoi(true)
    setMessage(null)
    const donnees = new FormData()
    if (fichierRef.current?.files?.[0]) donnees.append('fichier', fichierRef.current.files[0])
    const res = await envoyerFacture(table, id, donnees)
    setEnvoi(false)
    if (res.error) {
      setMessage({ type: 'erreur', texte: res.error })
      return
    }
    setMessage({ type: 'info', texte: 'Facture envoyée.' })
    if (fichierRef.current) fichierRef.current.value = ''
  }

  async function telecharger() {
    const res = await obtenirLienFacture(table, id)
    if (res.error) {
      setMessage({ type: 'erreur', texte: res.error })
      return
    }
    if (res.url) window.open(res.url, '_blank', 'noopener')
  }

  if (!peutModifier) {
    return dejaEnvoyee ? (
      <p className="text-xs text-gray-400">Facture envoyée le {invoiceSentDate}.</p>
    ) : null
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-gray-400 mb-1">Facture (PDF)</label>
      {dejaEnvoyee && (
        <p className="text-xs text-gray-400">
          Envoyée le {invoiceSentDate} ·{' '}
          <button type="button" onClick={telecharger} className="text-blue-400 hover:underline">
            Télécharger
          </button>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fichierRef}
          type="file"
          accept="application/pdf"
          className="text-xs text-gray-300 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-700 file:px-3 file:py-1.5 file:text-xs file:text-white hover:file:bg-gray-600"
        />
        <button
          type="button"
          disabled={envoi}
          onClick={envoyer}
          className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-600 disabled:opacity-50"
        >
          {envoi ? 'Envoi…' : dejaEnvoyee ? 'Renvoyer la facture' : 'Envoyer la facture par courriel'}
        </button>
      </div>
      {message && (
        <p className={`text-xs ${message.type === 'erreur' ? 'text-red-400' : 'text-emerald-400'}`}>{message.texte}</p>
      )}
    </div>
  )
}
