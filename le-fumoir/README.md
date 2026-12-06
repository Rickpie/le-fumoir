# PC Le Fumoir

Boutique en ligne de charcuterie artisanale (viandes salées, fumées, séchées), avec un espace d'administration (commandes, factures, produits, calcul des prix de revient).

Site : https://www.pc-fumoir.fr

## Stack

- **Front** : React 19 + Vite, React Router, Tailwind CSS v4, framer-motion, lucide-react
- **Back** : Supabase (base Postgres, authentification, stockage des photos, fonctions serveur)
- **Paiement** : Stripe Checkout en *capture manuelle* (le client est débité seulement quand l'admin valide la commande)
- **Mails** : Resend (mails de commande depuis les fonctions serveur ; mails de connexion via le SMTP Supabase)
- **Hébergement** : Vercel, déployé automatiquement à chaque push sur `main`

## Lancer le projet en local

```bash
cd le-fumoir
npm install
npm run dev        # http://localhost:5173
```

Un fichier `.env` (non versionné) est nécessaire :

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Autres commandes : `npm run build` (version de production dans `dist/`), `npm run lint` (vérification du code).

## Organisation du code (`src/`)

| Dossier | Contenu |
|---|---|
| `pages/` | Pages publiques (boutique, fiche produit, panier, profil, connexion, calculatrice…) |
| `pages/admin/` | Espace admin (`/admin`), protégé par `RouteProtegee` (rôle `admin` dans la table `profils`) : `bibliotheque/` (catalogue et prix conseillés), `produits/` (fiche produit), `commandes/`, `clients/` |
| `guide/` | Le guide du fumage, réservé aux membres : textes en Markdown dans `guide/textes/`, sommaire dans `catalogue.js` |
| `components/` | Composants partagés (SEO, éditeur de texte, filet d'erreur), `layout/` (menu, thème d'affichage), `ui/` (bouton, carte, info-bulle) |
| `context/` | État global : `AuthContext` (utilisateur + profil), `PanierContext` (panier, sauvegardé dans le navigateur), `NotificationContext` (messages et confirmations) |
| `hooks/` | Comptage des visites, anti-robot des formulaires, pastilles de l'admin |
| `utils/` | Calculs et formats : prix conseillé, remise, montants en euros, pluriels, photos, nettoyage du HTML… |
| `config/entreprise.js` | Informations légales de l'entreprise (SIRET, adresse…) et activation des pages légales |
| `index.css` | Thèmes (variables `--f-*` : sombre par défaut, `clair`, `confort`) et styles globaux |

Le thème est choisi avant l'affichage par `public/theme.js` (fichier séparé : la politique de sécurité de `vercel.json` interdit les scripts écrits dans `index.html`).

Les fonctions serveur Supabase sont dans `../supabase/functions/` (paiement, encaissement, remboursement, webhook Stripe, promos, suppression de compte).

## Points d'attention

- **Mot de passe oublié** : le modèle de mail Supabase « Reset password » doit utiliser
  `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery` ; la page `/reinitialiser-mot-de-passe` valide le jeton au moment de l'envoi du formulaire (sinon les antivirus de messagerie grillent le lien).
- **Projet Supabase gratuit** : mis en pause après ~7 jours sans activité. Le workflow GitHub `.github/workflows/supabase-keep-alive.yml` l'interroge tous les 3 jours.
- **Noms de colonnes** : `produits.nbr_clics`, `commandes.total`.
