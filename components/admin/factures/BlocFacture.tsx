'use client'

import { useState } from 'react'
import { envoyerFacture } from '@/lib/actions/factures'

// Bloc « Facture » des fiches partenaire et exposant (section ④). Envoie un
// courriel avec un lien vers la facture (QuickBooks ou autre, déjà collé
// dans le champ « URL de la facture » juste au-dessus). Indépendant du
// formulaire principal : l'envoi est immédiat, sans attendre
// « Enregistrer les modifications ». Visible en édition seulement.

export function BlocFacture({
  table,
  id,
  invoiceUrl,
  invoiceSentDate,
  peutModifier,
}: {
  table: 'partners' | 'exhibitors'
  id: string
  invoiceUrl: string | null
  invoiceSentDate: string | null
  peutModifier: boolean
}) {
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState<{ type: 'erreur' | 'info'; texte: string } | null>(null)

  async function envoyer() {
    setEnvoi(true)
    setMessage(null)
    const res = await envoyerFacture(table, id)
    setEnvoi(false)
    setMessage(res.error ? { type: 'erreur', texte: res.error } : { type: 'info', texte: 'Facture envoyée.' })
  }

  if (!peutModifier) {
    return invoiceSentDate ? <p className="text-xs text-gray-400">Facture envoyée le {invoiceSentDate}.</p> : null
  }

  return (
    <div className="space-y-2">
      {invoiceSentDate && <p className="text-xs text-gray-400">Dernier envoi le {invoiceSentDate}.</p>}
      <button
        type="button"
        disabled={envoi || !invoiceUrl}
        onClick={envoyer}
        title={invoiceUrl ? undefined : "Collez d'abord l'URL de la facture ci-dessus"}
        className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-600 disabled:opacity-50"
      >
        {envoi ? 'Envoi…' : invoiceSentDate ? 'Renvoyer la facture par courriel' : 'Envoyer la facture par courriel'}
      </button>
      {message && (
        <p className={`text-xs ${message.type === 'erreur' ? 'text-red-400' : 'text-emerald-400'}`}>{message.texte}</p>
      )}
    </div>
  )
}
