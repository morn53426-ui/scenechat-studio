# SceneChat Studio v3.1.0

Plateforme de création audiovisuelle et de **simulations fictives** de conversations.
Aucun message n’est jamais transmis à un vrai contact ; toutes les conversations,
personnages et médias sont fictifs. Chaque export (PNG et HTML) porte un filigrane
verrouillé « SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE ».

## Démarrage

```bash
npm install
npm run dev        # http://127.0.0.1:4173
```

## Tests

```bash
npm test           # unitaires + composants (Vitest)
npm run test:e2e   # build + Playwright (Edge)
```

## Fonctionnalités

- Discussions premium : bulles groupées, avatars, dates, réactions, réponses citées,
  accusés de lecture, copie.
- Messages texte, image, vidéo, notes vocales (simulation), audio, pièces jointes,
  aperçus de liens et notes de production.
- Composition moderne : brouillons, emojis, vocal fictif, aperçu de pièce jointe, envoi.
- Personnalisation complète (Direction artistique) : thèmes Cinéma/Papier, accents,
  fonds, typographies, densité, casting, nouvelle scène.
- Exports PNG haute définition et page HTML autonome (fonctionne hors ligne),
  filigrane intégré et non supprimable par rognage.
- Responsive desktop, tablette et mobile, sans débordement horizontal.

Le détail de la refonte, les captures avant/après et les résultats de tests sont dans
**[RAPPORT.md](RAPPORT.md)**.
