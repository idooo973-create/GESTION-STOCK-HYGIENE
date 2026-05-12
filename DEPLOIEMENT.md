# 🚀 Guide de déploiement — Couzeo Stock

## Prérequis
- Un compte **GitHub** (gratuit) : https://github.com
- Un compte **Vercel** (gratuit) : https://vercel.com

---

## Étape 1 — Mettre le projet sur GitHub

### Option A — Via l'interface GitHub (sans terminal)
1. Aller sur https://github.com → **New repository**
2. Nommer le dépôt : `couzeo-stock`  
3. Cocher **Private** si vous ne voulez pas que ce soit public
4. Cliquer **Create repository**
5. Cliquer **uploading an existing file**
6. Glisser-déposer **tous les fichiers du dossier** `couzeo-stock/`
7. Cliquer **Commit changes**

### Option B — Via terminal (si Node.js installé)
```bash
cd couzeo-stock
git init
git add .
git commit -m "🚀 Couzeo Stock v1.0"
git remote add origin https://github.com/VOTRE_PSEUDO/couzeo-stock.git
git push -u origin main
```

---

## Étape 2 — Déployer sur Vercel (recommandé)

1. Aller sur https://vercel.com → **Sign in with GitHub**
2. Cliquer **Add New Project**
3. Sélectionner le dépôt `couzeo-stock`
4. Vercel détecte automatiquement React — laisser les paramètres par défaut
5. Cliquer **Deploy** ✓

⏱ Le déploiement prend environ **2 minutes**.

Vous obtenez une URL du type :  
👉 `https://couzeo-stock.vercel.app`

### Domaine personnalisé (optionnel)
Dans Vercel → Settings → Domains → ajouter `stock.couzeo.fr` ou tout autre domaine.

---

## Étape 3 — Installer l'app sur smartphone (PWA)

### Sur iPhone (Safari)
1. Ouvrir l'URL dans **Safari** (pas Chrome)
2. Taper l'icône **Partager** (carré avec flèche vers le haut)
3. Faire défiler → **Sur l'écran d'accueil**
4. Nommer l'app **Couzeo Stock** → **Ajouter**

### Sur Android (Chrome)
1. Ouvrir l'URL dans **Chrome**
2. Chrome affiche automatiquement une bannière **"Ajouter à l'écran d'accueil"**
3. Sinon : menu ⋮ → **Ajouter à l'écran d'accueil**

✅ L'app s'installe comme une vraie application, sans passer par l'App Store.

---

## Alternative — Netlify

1. Aller sur https://netlify.com → **Sign in with GitHub**
2. Cliquer **Add new site** → **Import an existing project**
3. Choisir le dépôt `couzeo-stock`
4. Build command : `npm run build`  
   Publish directory : `build`
5. Cliquer **Deploy site**

---

## Fonctionnement hors ligne (offline)

Grâce au Service Worker, l'application fonctionne **sans connexion internet** après la première visite. Les données sont stockées localement dans le navigateur.

> ⚠️ **Important** : les données sont stockées dans le navigateur de chaque utilisateur séparément. Pour une base de données partagée entre plusieurs appareils, une évolution avec Supabase ou Firebase serait nécessaire.

---

## Mise à jour de l'application

Pour mettre à jour l'app (nouveau produit, correction) :
1. Modifier le fichier `src/App.jsx`
2. Faire un `git push` sur GitHub
3. Vercel redéploie automatiquement en 2 minutes ✓

---

## Structure du projet

```
couzeo-stock/
├── public/
│   ├── index.html       ← Page HTML principale (PWA meta tags)
│   ├── manifest.json    ← Manifest PWA (nom, icônes, couleurs)
│   ├── sw.js            ← Service Worker (cache offline)
│   ├── icon-192.png     ← Icône app (192×192)
│   └── icon-512.png     ← Icône app (512×512)
├── src/
│   ├── index.js         ← Point d'entrée React + enregistrement SW
│   └── App.jsx          ← Application complète
├── package.json         ← Dépendances React
├── vercel.json          ← Config déploiement Vercel
└── netlify.toml         ← Config déploiement Netlify (alternative)
```

---

*Couzeo Stock v1.0 — Centre aquatique Couzeo*
