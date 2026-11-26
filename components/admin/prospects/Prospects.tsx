'use client'

import { useMemo, useState } from 'react'
import {
  archiverProspect,
  creerProspect,
  envoyerInvitation,
  importerProspects,
  marquerStatutProspect,
  restaurerProspect,
  supprimerProspect,
  type DonneesProspect,
} from '@/lib/actions/prospects'
import { URL_SITE } from '@/lib/site'
import type { Prospect, ProspectStatus } from '@/lib/supabase/types'

// Onglet Prospection : liste séparée des partners/exhibitors (voir
// docs/prospection.md). Une invitation renvoie l'entreprise vers le
// formulaire public avec son code de suivi ; si elle dépose une demande,
// celle-ci apparaît dans l'onglet Demandes, reliée à ce prospect.

type Executer = (fn: () => Promise<{ error?: string; avertissement?: string }>, succes?: string) => Promise<boolean>

const STATUTS: Record<ProspectStatus, { libelle: string; classe: string }> = {
  a_contacter: { libelle: 'À contacter', classe: 'bg-gray-700 text-gray-300' },
  invite: { libelle: 'Invité', classe: 'bg-blue-500/15 text-blue-300' },
  relance: { libelle: 'Relancé', classe: 'bg-amber-500/15 text-amber-300' },
  repondu: { libelle: 'Répondu', classe: 'bg-emerald-500/15 text-emerald-300' },
  decline: { libelle: 'Décliné', classe: 'bg-gray-800 text-gray-400' },
  sans_suite: { libelle: 'Sans suite', classe: 'bg-gray-800 text-gray-500' },
}

type Filtre = 'actifs' | 'tous' | ProspectStatus

const lienDuCode = (code: string) => `${URL_SITE}/devenir-partenaire?ref=${encodeURIComponent(code)}`

export function Prospects({
  prospects,
  prospectsArchives,
  peutModifier,
  peutSupprimer,
  executer,
  allerAuxDemandes,
}: {
  prospects: Prospect[]
  prospectsArchives: Prospect[]
  peutModifier: boolean
  peutSupprimer: boolean
  executer: Executer
  allerAuxDemandes: () => void
}) {
  const [filtre, setFiltre] = useState<Filtre>('actifs')
  const [recherche, setRecherche] = useState('')
  const [choisiId, setChoisiId] = useState<string | null>(null)
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [importOuvert, setImportOuvert] = useState(false)

  const liste = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return prospects
      .filter((p) =>
        filtre === 'tous' ? true : filtre === 'actifs' ? p.status !== 'decline' && p.status !== 'sans_suite' : p.status === filtre
      )
      .filter(
        (p) =>
          !q ||
          p.company_name.toLowerCase().includes(q) ||
          p.contact_name?.toLowerCase().includes(q) ||
          p.contact_email?.toLowerCase().includes(q)
      )
  }, [prospects, filtre, recherche])

  const choisi = prospects.find((p) => p.id === choisiId) ?? null

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <select
            value={filtre}
            onChange={(e) => setFiltre(e.target.value as Filtre)}
            className="bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="actifs" className="bg-gray-900">Actifs (hors déclinés/sans suite)</option>
            <option value="tous" className="bg-gray-900">Tous</option>
            {(Object.keys(STATUTS) as ProspectStatus[]).map((s) => (
              <option key={s} value={s} className="bg-gray-900">{STATUTS[s].libelle}</option>
            ))}
          </select>
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher (nom, contact, courriel)…"
            className="bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          <span className="text-sm text-gray-500">{liste.length} prospect{liste.length > 1 ? 's' : ''}</span>
          {peutModifier && (
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={() => setImportOuvert((v) => !v)} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">
                Importer une liste
              </button>
              <button type="button" onClick={() => setFormulaireOuvert((v) => !v)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500">
                + Prospect
              </button>
            </div>
          )}
        </div>

        {formulaireOuvert && (
          <FormulaireProspect
            executer={executer}
            onTermine={() => setFormulaireOuvert(false)}
          />
        )}
        {importOuvert && (
          <ImportProspects executer={executer} onTermine={() => setImportOuvert(false)} />
        )}

        {liste.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-gray-400">Aucun prospect dans cette vue.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="text-left py-3 px-3 font-medium">Entreprise</th>
                  <th className="text-left py-3 px-3 font-medium">Contact</th>
                  <th className="text-left py-3 px-3 font-medium">Statut</th>
                  <th className="text-left py-3 px-3 font-medium">Dernière action</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setChoisiId(p.id)}
                    className={`cursor-pointer border-t border-white/5 transition-colors hover:bg-white/5 ${choisiId === p.id ? 'bg-white/10' : ''}`}
                  >
                    <td className="py-3 px-3 font-medium text-white">{p.company_name}</td>
                    <td className="py-3 px-3 text-gray-300">
                      <div>{p.contact_name || <span className="text-gray-500">—</span>}</div>
                      <div className="text-xs text-gray-500">{p.contact_email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUTS[p.status].classe}`}>{STATUTS[p.status].libelle}</span>
                    </td>
                    <td className="py-3 px-3 text-gray-400 whitespace-nowrap">
                      {dateAction(p) ? new Date(dateAction(p)!).toLocaleDateString('fr-CA') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {prospectsArchives.length > 0 && (
          <div className="mt-8">
            <h3 className="mb-2 text-sm font-semibold text-gray-300">Prospects archivés</h3>
            <ul className="space-y-1 text-sm text-gray-400">
              {prospectsArchives.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <span>{p.company_name}</span>
                  <div className="flex gap-2">
                    {peutModifier && (
                      <button type="button" onClick={() => executer(() => restaurerProspect(p.id), 'Prospect restauré.')} className="text-xs text-blue-300 hover:underline">
                        Restaurer
                      </button>
                    )}
                    {peutSupprimer && (
                      <button
                        type="button"
                        onClick={() => window.confirm(`Supprimer définitivement ${p.company_name} ?`) && executer(() => supprimerProspect(p.id), 'Prospect supprimé.')}
                        className="text-xs text-red-300 hover:underline"
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {choisi ? (
        <DetailProspect
          key={choisi.id}
          prospect={choisi}
          peutModifier={peutModifier}
          peutSupprimer={peutSupprimer}
          executer={executer}
          allerAuxDemandes={allerAuxDemandes}
        />
      ) : (
        <aside className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-gray-400 h-fit">
          Choisissez un prospect pour voir le détail, envoyer l&apos;invitation ou suivre sa réponse.
        </aside>
      )}
    </div>
  )
}

function dateAction(p: Prospect): string | null {
  return p.responded_at ?? p.last_relance_at ?? p.invited_at ?? null
}

function FormulaireProspect({ executer, onTermine }: { executer: Executer; onTermine: () => void }) {
  const [valeurs, setValeurs] = useState<DonneesProspect>({ company_name: '', contact_name: '', contact_email: '', website_url: '', internal_notes: '' })
  const [envoi, setEnvoi] = useState(false)

  const champ = 'w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500'

  async function soumettre(e: React.FormEvent) {
    e.preventDefault()
    if (!valeurs.company_name.trim()) return
    setEnvoi(true)
    const ok = await executer(() => creerProspect(valeurs), 'Prospect ajouté.')
    setEnvoi(false)
    if (ok) onTermine()
  }

  return (
    <form onSubmit={soumettre} className="mb-4 grid gap-2 rounded-xl border border-white/10 bg-white/5 p-4 sm:grid-cols-2">
      <input required placeholder="Nom de l'entreprise" value={valeurs.company_name} onChange={(e) => setValeurs((v) => ({ ...v, company_name: e.target.value }))} className={champ} />
      <input placeholder="Contact" value={valeurs.contact_name ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, contact_name: e.target.value }))} className={champ} />
      <input type="email" placeholder="Courriel" value={valeurs.contact_email ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, contact_email: e.target.value }))} className={champ} />
      <input placeholder="Site web (https://...)" value={valeurs.website_url ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, website_url: e.target.value }))} className={champ} />
      <textarea placeholder="Notes internes" rows={2} value={valeurs.internal_notes ?? ''} onChange={(e) => setValeurs((v) => ({ ...v, internal_notes: e.target.value }))} className={`${champ} sm:col-span-2 resize-none`} />
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={envoi} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50">Ajouter</button>
        <button type="button" onClick={onTermine} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">Annuler</button>
      </div>
    </form>
  )
}

function ImportProspects({ executer, onTermine }: { executer: Executer; onTermine: () => void }) {
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [resume, setResume] = useState<string | null>(null)

  async function importer() {
    const lignes = texte.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lignes.length === 0) return
    setEnvoi(true)
    let message = ''
    await executer(async () => {
      const r = await importerProspects(lignes)
      if (r.error) return r
      message = `${r.ajoutes ?? 0} ajouté(s)${r.ignores?.length ? `, ${r.ignores.length} ignoré(s) (déjà partenaire, exposant ou prospect) : ${r.ignores.join(', ')}` : ''}.`
      return {}
    }, undefined)
    setEnvoi(false)
    setResume(message)
    setTexte('')
  }

  return (
    <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="mb-2 text-xs text-gray-400">
        Une entreprise par ligne : <code className="text-gray-300">Nom ; Contact ; Courriel ; Site ; Notes</code> (seul le nom est obligatoire). Les entreprises déjà partenaires, exposantes ou déjà en prospection sont ignorées automatiquement.
      </p>
      <textarea
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        rows={6}
        placeholder={'Isogeo; Mathieu Becker; commercial@isogeo.fr\nCansel; Rosa Franze; rosa.franze@cansel.ca'}
        className="w-full resize-y bg-white/10 border border-white/10 rounded-lg px-3 py-2 font-mono text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
      />
      {resume && <p className="mt-2 text-xs text-gray-300">{resume}</p>}
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={envoi} onClick={importer} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50">Importer</button>
        <button type="button" onClick={onTermine} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20">Fermer</button>
      </div>
    </div>
  )
}

function DetailProspect({
  prospect: p,
  peutModifier,
  peutSupprimer,
  executer,
  allerAuxDemandes,
}: {
  prospect: Prospect
  peutModifier: boolean
  peutSupprimer: boolean
  executer: Executer
  allerAuxDemandes: () => void
}) {
  const [envoi, setEnvoi] = useState(false)
  const [lienCopie, setLienCopie] = useState(false)
  const lien = lienDuCode(p.code)

  async function action(fn: () => Promise<{ error?: string; avertissement?: string }>, succes?: string) {
    setEnvoi(true)
    await executer(fn, succes)
    setEnvoi(false)
  }

  const bouton = 'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50'

  return (
    <aside className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-4 h-fit">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">{p.company_name}</h2>
          {p.website_url && (
            <a href={p.website_url} target="_blank" rel="noreferrer" className="text-xs text-blue-300 hover:underline">{p.website_url}</a>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUTS[p.status].classe}`}>{STATUTS[p.status].libelle}</span>
      </div>

      <div className="space-y-1 text-sm">
        <p className="text-gray-200">{p.contact_name || <span className="text-gray-500">Contact non précisé</span>}</p>
        {p.contact_email && <a href={`mailto:${p.contact_email}`} className="block text-blue-300 hover:underline break-all">{p.contact_email}</a>}
        {p.contact_phone && <a href={`tel:${p.contact_phone.replace(/[^0-9+]/g, '')}`} className="block text-gray-300 hover:underline">{p.contact_phone}</a>}
      </div>

      {p.internal_notes && (
        <div>
          <p className="text-xs text-gray-500 mb-1">Notes internes</p>
          <p className="whitespace-pre-wrap rounded-lg bg-black/20 p-3 text-sm text-gray-200">{p.internal_notes}</p>
        </div>
      )}

      <div>
        <p className="text-xs text-gray-500 mb-1">Lien d&apos;invitation</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-black/20 px-2 py-1.5 text-xs text-gray-300">{lien}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(lien).then(() => {
                setLienCopie(true)
                setTimeout(() => setLienCopie(false), 2000)
              })
            }}
            className={`${bouton} bg-white/10 text-white hover:bg-white/20`}
          >
            {lienCopie ? 'Copié !' : 'Copier'}
          </button>
        </div>
      </div>

      {p.status === 'repondu' && (
        <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <p>Ce prospect a déposé une demande sur le site.</p>
          <button type="button" onClick={allerAuxDemandes} className={`${bouton} bg-white/10 text-white hover:bg-white/20`}>
            Voir dans l&apos;onglet Demandes
          </button>
        </div>
      )}

      {peutModifier && (
        <>
          {!p.contact_email && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">Ajoutez un courriel de contact pour pouvoir envoyer l&apos;invitation.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {p.status !== 'repondu' && p.status !== 'decline' && p.status !== 'sans_suite' && (
              <button
                type="button"
                disabled={envoi || !p.contact_email}
                onClick={() => action(() => envoyerInvitation(p.id), 'Invitation envoyée.')}
                className={`${bouton} bg-blue-600 text-white hover:bg-blue-500`}
              >
                {p.status === 'a_contacter' ? "Envoyer l'invitation" : 'Relancer'}
              </button>
            )}
            {p.status !== 'decline' && (
              <button type="button" disabled={envoi} onClick={() => action(() => marquerStatutProspect(p.id, 'decline'))} className={`${bouton} bg-white/10 text-gray-200 hover:bg-white/20`}>Décliné</button>
            )}
            {p.status !== 'sans_suite' && (
              <button type="button" disabled={envoi} onClick={() => action(() => marquerStatutProspect(p.id, 'sans_suite'))} className={`${bouton} bg-white/10 text-gray-200 hover:bg-white/20`}>Sans suite</button>
            )}
            <button type="button" disabled={envoi} onClick={() => action(() => archiverProspect(p.id), 'Prospect archivé.')} className={`${bouton} bg-white/10 text-gray-200 hover:bg-white/20`}>Archiver</button>
            {peutSupprimer && (
              <button
                type="button"
                disabled={envoi}
                onClick={() => window.confirm(`Supprimer définitivement ${p.company_name} ?`) && action(() => supprimerProspect(p.id), 'Prospect supprimé.')}
                className={`${bouton} bg-red-600 text-white hover:bg-red-500`}
              >
                Supprimer
              </button>
            )}
          </div>
        </>
      )}
    </aside>
  )
}
