# CivilEstimateur — interface

Application React (Vite) de métré et de devis quantitatif estimatif. Le moteur de calcul vient du dépôt
`civilestimateurB` (version fixée dans `package.json`). Base de prix : RPR 27.0.

## Stack et environnements

![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JavaScript ESM](https://img.shields.io/badge/JavaScript-ESM-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![jsPDF](https://img.shields.io/badge/jsPDF-4-DC2626?style=for-the-badge)
![PDF.js](https://img.shields.io/badge/PDF.js-6-B91C1C?style=for-the-badge)
![Node.js 22.12+](https://img.shields.io/badge/Node.js-22.12%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Frontend-000000?style=for-the-badge&logo=vercel&logoColor=white)

- **Interface** — React, Vite, Tailwind CSS et Lucide React.
- **Calcul** — moteur partagé `civilestimateur-engine`, maintenu dans [civilestimateurB](https://github.com/eudes225-01/civilestimateurB).
- **Documents** — PDF.js pour la lecture des PDF et jsPDF pour l’export local de secours. L’export serveur utilise l’API.
- **Services** — Supabase Auth, API Express et déploiement sur Vercel.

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
