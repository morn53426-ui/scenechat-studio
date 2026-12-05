# SceneChat Studio v3.1.0 — Refonte premium de l’interface des discussions

**Branche :** `feat/premium-chat-ui` (basée sur `release/v3.1.0`, `main` non modifiée)
**Statut :** livré et testé localement — voir résultats réels ci-dessous.

> **Important — état de départ.** Le dépôt GitHub `morn53426-ui/scenechat-studio` était
> **vide** sur `main` comme sur `release/v3.1.0` (uniquement `README.md` et `.gitignore`).
> Il n’existait donc aucune interface « avant » à refondre : l’application a été construite
> intégralement depuis zéro sur la branche dédiée. Les captures « avant » montrent cet état
> initial ; aucune ancienne UI n’a été inventée.

---

## 1. Ce qui a été construit

Une application React 18 + TypeScript + Vite, au design « atelier cinéma » sombre
(accent or, panneaux Direction artistique, thème clair **Papier** en alternative),
entièrement fictive : aucun message n’est jamais transmis à un vrai contact et aucun
logo officiel n’est utilisé.

### Espace de discussion premium
- Bulles entrantes/sortantes avec avatars colorés des personnages, nom de l’auteur
  au premier message d’un groupe, regroupement visuel des messages consécutifs du
  même auteur, séparateurs de dates (« Aujourd’hui », « Hier »…).
- Réactions emoji (ajout, changement, retrait au second clic, double-clic sur mobile),
  réponses citées avec aperçu du message parent, copie dans le presse-papiers.
- Accusés de livraison par icônes (envoyé → livré → lu) et horodatages affichables/
  masquables depuis les préférences de scène.
- Carte d’introduction de scène (plaque de tournage « INT. 07 SCÈNE »), pied de scène
  « FIN DE LA SCÈNE », badge **SIMULATION FICTIVE** visible dans l’en-tête, la barre
  latérale, la composition et chaque message spécial.

### Tous les types de messages
- **Texte** avec bulles typées et groupement.
- **Image** (illustrations SVG d’origine : rame, quai, Belleville, studio) avec
  lightbox plein écran.
- **Vidéo** : vignette, bouton Lecture, durée, nom de fichier fictif.
- **Note vocale** : lecteur à ondes sonores avec lecture simulée animée.
- **Audio** via la même bulle vocale.
- **Pièce jointe** (ex. `storyboard_quai_v4.pdf`, taille affichée, « pièce jointe fictive »).
- **Aperçu de lien** (domaine, titre, description — carte « Dossier de production »).
- **Message spécial** « Note de production » (carte dédiée, mention NOTE).
- **Système** : message d’accueil de scène « La scène est ouverte… ».

### Barre de composition moderne
- Zone de saisie auto-redimensionnée, **Entrée pour envoyer / Maj+Entrée** pour un saut de ligne.
- Boutons : ajouter un média (image/vidéo fictive ou fichier réel lu localement, ≤ 25 Mo),
  **enregistrement vocal fictif** (compteur, annuler/terminer, aucun micro activé — mention
  explicite), sélecteur d’emojis (insertion au curseur), bascule « note de production »,
  envoi avec retour visuel animé.
- **Aperçu de la pièce jointe** avant envoi (nom, taille, badge FICTIF, suppression).
- **Brouillons** conservés par conversation (localStorage), indicateur « Brouillon enregistré »,
  filtres latéraux Toutes / Non lues / Brouillons, recherche de conversations.
- Réponses citées depuis la barre (bandeau « Réponse à … »), avec accusés qui évoluent
  après l’envoi et **réponse automatique simulée** du personnage (désactivable).

### Personnalisation (panneau « Direction artistique »)
- Deux thèmes : **Cinéma** (sombre) et **Papier** (clair) ; 5 accents (Or cinéma, Menthe,
  Rose, Ciel, Ambre) appliqués en variables CSS.
- Fonds de conversation (Studios, Noir & or, Belleville, Aurore, Papier) ; rayon des bulles ;
  densité Compacte/Confort/Ample ; taille du texte (curseur 85–115 %) ; 3 typographies
  (Éditorial, Classique, Technique).
- Casting : renommer les personnages, changer leurs initiales et la teinte de leur avatar.
- Préférences de scène : horodatages, réponses automatiques, panneau ouvert/fermé.
- **Nouvelle scène** : formulaire (titre, projet, slug, personnage fictif, initiales, teinte)
  avec aperçu du casting en direct ; raccourci clavier `N`.
- Persistance locale complète (scènes, messages, réactions, brouillons, préférences).

### Exports verrouillés « SIMULATION FICTIVE »
- **Exporter** (en-tête, menu ⋯, carte d’intro, panneau artistique) ouvre une modale avec
  aperçu et mention « Filigrane verrouillé ».
- **PNG haute définition (×2)** dessiné en canvas : bandeau fixe en bas de page
  « SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE · SceneChat Studio », motif répété en
  diagonale sur toute la page et badge en en-tête — impossible à rogner sans perdre
  le contenu.
- **Page HTML autonome** : styles intégrés, médias intégrés en `data:` (fonctionne hors
  ligne, sans le serveur), filigrane fixe à l’écran **et à l’impression**
  (`@media print{.watermark{position:fixed}}`).
- Noms de fichiers suffixés `_simulation-fictive.png` / `.html`.

### Responsive
- **Desktop** (≥ 1180 px) : rail + conversations + scène (+ panneau artistique en colonne).
- **Tablette / petit portable** : le panneau artistique devient un tiroir à droite.
- **Mobile** (≤ 980 px) : rail masqué, conversations en tiroir gauche avec voile
  cliquable, en-tête compacte, bulles pleine largeur relative, outils de message
  toujours visibles sur tactile, double-tap pour réagir ❤️.
- Aucun débordement horizontal mesuré aux formats 360, 390, 768, 1024 et 1440 px
  (assertions automatisées : `scrollWidth ≤ clientWidth`, boîtes des tiroirs dans le viewport).

---

## 2. Captures

### Avant (état initial du dépôt)
Le dépôt ne contenait que deux lignes :

```md
# scenechat-studio
Plateforme de création audiovisuelle et de simulations fictives de conversations.
```

Aucune interface, aucun code : tout ce qui suit est la construction initiale complète.

### Après

| Capture | Description |
|---|---|
| ![Desktop — conversation](docs/captures/01-desktop-conversation.png) | Desktop 1440 px, fin de la scène « Le Dernier Métro » (pièce jointe, vidéo, accusé de lecture) |
| ![Desktop — introduction](docs/captures/02-desktop-intro.png) | Carte d’introduction de scène, plaque « INT. 07 SCÈNE », badge SIMULATION FICTIVE |
| ![Thème Papier](docs/captures/03-desktop-papier.png) | Thème clair Papier, accent Or, panneau Direction artistique ouvert |
| ![Modale d’export](docs/captures/04-export-modal.png) | Modale d’export : PNG / HTML, « Filigrane verrouillé », aperçu avec watermark |
| ![Tablette](docs/captures/05-tablette-1024.png) | Format tablette / petit portable 1024 px |
| ![Mobile](docs/captures/06-mobile-conversation.png) | Mobile 390 px, bulles et composition compactes |
| ![Mobile — intro](docs/captures/07-mobile-intro.png) | Mobile, carte d’introduction empilée |
| ![Mobile — conversations](docs/captures/08-mobile-conversations.png) | Mobile, tiroir des conversations ouvert |
| ![Mobile — direction artistique](docs/captures/09-mobile-inspector.png) | Mobile, panneau artistique en plein écran |
| ![Export PNG](docs/captures/export-png-simulation-fictive.png) | Export PNG téléchargé : motif « SIMULATION FICTIVE » répété + bandeau bas verrouillé |
| ![Export HTML autonome](docs/captures/export-html-standalone.png) | Page HTML exportée, rouverte hors ligne : filigrane fixe visible, images intégrées |

---

## 3. Tests réellement exécutés

### Tests unitaires / composants — `npm test` (Vitest + Testing Library, jsdom)
**26/26 tests passent** (3 fichiers) :

- `src/state/store.test.ts` (9) — reducer : envoi, statuts envoyée→livrée→lue, réactions,
  réponses, brouillons, création de scène, sélecteurs de conversations.
- `src/lib/export.test.ts` (6) — HTML : filigrane présent, motif répété, `@media print`
  fixe, médias intégrés en `data:` (aucun `src="/media/…"`), noms de fichiers suffixés.
- `src/App.test.tsx` (11) — rendu de tous les types de messages + watermark ; réaction /
  changement / retrait ; réponse citée + accusés ; brouillon + emoji + note de production ;
  enregistrement vocal fictif + aperçu + envoi de la bulle audio ; modale d’export et
  téléchargement HTML (ancre cliquée une fois, toast de statut) ; création de scène avec
  personnage fictif ; personnalisation thème Papier / accent Menthe / typographie Technique ;
  horodatages masquables ; fermeture du tiroir mobile ; copie presse-papiers.

### Tests de bout en bout — `npm run test:e2e` (Playwright, Edge, build de production servi par `vite preview`)
Suite complète (24 tests exécutés, 6 ignorés par conception : doublons projet mobile
pour les contextes explicites responsive/captures) :

- **18 tests passent** sur desktop + mobile : affichage de tous les types de messages
  (image zoomable, vidéo, vocale, PDF, lien, note, système), **zéro erreur console/page**,
  réactions, réponses, accusés, composition (emoji, note de production, vocale fictive),
  **exports PNG et HTML réellement téléchargés** puis relus (HTML rouvert hors ligne :
  filigrane visible, images décodées), ouverture d’une nouvelle scène avec personnage
  fictif, application du thème Papier + accent personnalisé.
- **Responsive** vérifié à 360 / 390 / 768 / 1024 / 1440 px : pas de débordement horizontal
  du document ni de la zone de messages, composition visible dans le viewport, tiroirs
  conversations et direction artistique entièrement dans l’écran, fermeture par le voile.
- **Captures** régénérées à chaque run dans `.shots/` (les copies livrées sont dans
  `docs/captures/`).

> Note d’exécution : sur la machine de test (4 cœurs, charge élevée), un test responsive
> a échoué une fois par lenteur (délai d’affichage > 10 s) ; relancé isolément, il passe
> (32 s). Les délais d’attente de la suite ont été relevés en conséquence (20 s sur les
> sélecteurs critiques, 30 s de timeout unitaire, `prefers-reduced-motion` en E2E pour
> stabiliser les animations).

### Build
- `npm run build` (`tsc --noEmit && vite build`) : **succès**, 1607 modules,
  JS ≈ 260 kB (gzip ≈ 79 kB), CSS ≈ 86 kB (gzip ≈ 17 kB).

---

## 4. Lancer le projet

```bash
npm install
npm run dev        # développement sur http://127.0.0.1:4173
npm test           # 26 tests unitaires/composants
npm run test:e2e   # build + 18 tests Playwright (Edge)
npm run shots      # régénère les captures dans .shots/
```

## 5. Limites assumées (volontaires, cohérentes avec le cahier des charges)

- Application **100 % locale et fictive** : pas de backend, pas d’envoi réel, pas de micro ;
  l’enregistrement vocal est une simulation avec compteurs et ondes générées.
- Les médias de démonstration sont des illustrations SVG originales intégrées au projet ;
  les fichiers ajoutés par l’utilisateur sont lus localement (aperçu objet URL) et ne sont
  pas persistés.
- Les exports PNG/HTML sont générés côté client ; le filigrane est intégré aux pixels
  (PNG) et au document (HTML, fixe écran + impression), mais reste un filigrane
  dissuasif visible — pas une signature cryptographique.
- Le dépôt de départ étant vide, il n’y a pas de migration de données ni de régression
  d’ancienne interface à vérifier : la non-régression est couverte par les tests ci-dessus
  sur le store, les exports et l’interface complète.

## 6. Structure

```
src/
  App.tsx                 — assemblage, tiroirs mobile, modales
  state/store.tsx         — contexte + reducer, statuts, auto-réponse, persistance
  lib/export.ts           — exports HTML/PNG et filigranes verrouillés
  lib/mediaAssets.ts      — médias intégrés en data: pour les exports hors ligne
  components/chat/        — MessageBubble (tous types), MessageList, Composer
  components/Inspector.tsx— Direction artistique (apparence, casting, scène)
  components/Dialogs.tsx  — export, nouvelle scène, toast
  styles/                 — tokens, layout, chat, composer, panels, responsive
tests/e2e/                — chat.spec, responsive.spec, visual.spec (captures)
docs/captures/            — captures livrées (voir §2)
```
