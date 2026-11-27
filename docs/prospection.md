# Prospection

L'onglet **Prospection** (`/admin/organisations?onglet=prospection`) garde la liste des anciens partenaires et exposants à recontacter pour une édition, séparée des tables `partners` et `exhibitors`. Le comité y envoie une invitation par courriel qui renvoie l'entreprise vers le formulaire public **Devenir partenaire**, pour qu'elle dépose elle-même sa demande.

**Règle d'or : un prospect n'est jamais une fiche.** Tant qu'aucune demande n'est acceptée dans l'onglet Demandes, rien n'apparaît dans `partners`, `exhibitors` ni dans l'onglet Organisations.

## Le parcours

### 1. Ajouter des prospects

- **+ Prospect** : une fiche à la fois (nom, contact, courriel, site, notes).
- **Importer une liste** : coller plusieurs lignes, une entreprise par ligne, au format `Nom ; Contact ; Courriel ; Site ; Notes` (seul le nom est obligatoire). Les entreprises déjà présentes dans `partners`, `exhibitors` ou `prospects` (nom identique, fiches actives, comparaison insensible à la casse) sont ignorées automatiquement ; le résumé de l'import liste les entrées ignorées.
- Chaque prospect reçoit un **code de suivi** unique à la création (visible dans sa fiche, avec un bouton pour le copier).

### 2. Envoyer l'invitation

- Le bouton **Envoyer l'invitation** (puis **Relancer** pour les envois suivants) part du compte Gmail du comité (même configuration que les demandes de kiosque). Le courriel est en HTML (charte 2027 : crème/encre, boutons carrés), avec un repli en texte brut pour les clients qui ne rendent pas le HTML ; le contenu reste bilingue (FR puis EN, sections symétriques) et neutre sur le palier ou le type (partenaire/exposant) — l'entreprise choisit elle-même dans le formulaire. Chaque section (FR puis EN) commence par un bandeau reprenant le visuel du hero du site (texture du designer graphique en Figma, mot-symbole GÉOMTL pleine largeur, dates/lieu et slogan), généré une fois comme image statique (`public/images/brand/bandeau-courriel-prospection-fr.jpg`/`-en.jpg`) plutôt que recréé dynamiquement. Le gabarit met en avant les nouveautés de l'édition tout en insistant sur la continuité avec les éditions précédentes, et se termine par un rappel que les budgets 2027 se décident maintenant.
- Le lien du courriel pointe vers `/devenir-partenaire?ref=<code>`. Le statut passe à **Invité** au premier envoi, puis **Relancé** ensuite ; les dates sont gardées (`invited_at`, `last_relance_at`).
- Sans `GMAIL_UTILISATEUR`/`GMAIL_MOT_DE_PASSE` configurés, le bouton renvoie une erreur claire plutôt que d'échouer silencieusement.

### 3. Le prospect dépose sa demande

- Le code de suivi (`?ref=`) suit le visiteur jusqu'au formulaire, sans rien changer à ce qu'il voit.
- À l'enregistrement de la demande (`POST /api/demandes-kiosques`), si le code correspond à un prospect actif, la demande est reliée (`demandes_kiosques.prospect_id`) et le prospect passe au statut **Répondu** (`responded_at`). Un code absent, inconnu ou déjà archivé ne bloque jamais le dépôt de la demande.
- La fiche du prospect affiche alors un bouton vers l'onglet Demandes ; le traitement de la demande (Accepter, créer la fiche, etc.) suit exactement le parcours habituel — voir [Demandes de kiosque](demandes-kiosques.md).

### 4. Suivi manuel

- **Décliné** et **Sans suite** : statuts de fin, à mettre à jour manuellement (pas de relance automatique).
- **Archiver** retire le prospect des vues actives sans le supprimer ; **Fiches archivées**, en bas de la liste, permet de le restaurer ou (admin) de le supprimer définitivement.

Le rôle `viewer` voit tout, mais n'a aucun bouton d'action.

## Sécurité

Comme `demandes_kiosques`, la table `prospects` n'a aucun droit pour le rôle `anon` : seul le serveur (session du comité, rôle `admin`/`editor`) y écrit, selon les mêmes règles RLS. Le lien avec une demande se fait avec la clé service role déjà utilisée par la route publique, après la validation habituelle (CSRF, piège à robots, délai minimal, limites d'envoi) — voir [Demandes de kiosque § Sécurité](demandes-kiosques.md#sécurité).

## Données

- **Table** (schéma `geomtl2027`, migration [V013](../supabase/migrations/V013__prospects.sql)) : `prospects`, avec son `code` de suivi unique et son `status` (`a_contacter`, `invite`, `relance`, `repondu`, `decline`, `sans_suite`).
- **Lien** : `demandes_kiosques.prospect_id` (même migration), nullable — une seule source de vérité pour savoir qui a répondu, pas de colonne inverse sur `prospects`.
- Pas de suivi d'ouverture ou de clic du courriel : seul le dépôt effectif d'une demande est détecté.

## Configuration

Mêmes variables que les demandes de kiosque (`GMAIL_UTILISATEUR`, `GMAIL_MOT_DE_PASSE`, `COURRIEL_EXPEDITEUR`) — voir [Demandes de kiosque § Configuration](demandes-kiosques.md#configuration). Rien de plus à ajouter.

## Fichiers

| Fichier | Rôle |
|---|---|
| `components/admin/prospects/Prospects.tsx` | Onglet « Prospection » : liste, import, fiche détail |
| `lib/actions/prospects.ts` | Actions de l'admin : créer, importer, inviter/relancer, statuts, archiver |
| `lib/data/prospects.ts` | Lecture des prospects (actifs et archivés) |
| `lib/courriel.ts` | Transport Gmail partagé, gabarit HTML (charte 2027) et texte brut de repli de l'invitation |
| `app/api/demandes-kiosques/route.ts` | Liaison demande ↔ prospect (`relierProspect`) après l'enregistrement |
| `lib/demandes-kiosques.ts` | Champ `code_prospect`, transporté sans validation stricte |
| `app/[locale]/devenir-partenaire/page.tsx`, `components/partners/DevenirPartenaire.tsx`, `ModaleReservation.tsx` | Lecture du `?ref=` et transmission jusqu'au formulaire |

## À venir

- Pré-remplir le formulaire public à partir du code de suivi (nom de l'entreprise).
- Export CSV de la liste de prospection.
