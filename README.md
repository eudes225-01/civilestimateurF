# CivilEstimateur — interface

Application React (Vite) de métré et de devis quantitatif estimatif. Le moteur de calcul vient du dépôt
`civilestimateurB` (version fixée dans `package.json`). Base de prix : RPR 27.0.

## Démarrer en local

Node 22.12 ou plus récent.

```bash
npm ci
cp .env.example .env.local
npm run dev        # http://localhost:5173
npm test
npm run build      # produit dist/
```

Sans variables d’environnement, le métré, le DQE et le PDF simplifié fonctionnent dans le navigateur.
Les variables sont décrites dans `.env.example`, la connexion Google dans `docs/AUTH-GOOGLE.md`.

## Déployer

Voir `DEPLOIEMENT.md` du dépôt `civilestimateurB` (base de données, backend, puis interface).
