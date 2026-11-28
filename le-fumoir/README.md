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
| `pages/` | Pages publiques (boutique, fiche produit, panier, profil, connexion…) |
| `pages/admin/` | Espace admin (`/admin`), protégé par `RouteProtegee` (rôle `admin` dans la table `profils`) |
| `components/` | Composants partagés (SEO, éditeur de texte, upload photo) et `ui/` (boutons, cartes, badges) |
| `context/` | État global : `AuthContext` (utilisateur + profil), `PanierContext` (panier, sauvegardé dans le navigateur) |
| `utils/` | Fonctions utilitaires (traduction des erreurs d'authentification) |
| `index.css` | Thème (variables `--f-*`) et styles globaux |

Les fonctions serveur Supabase sont dans `../supabase/functions/` (paiement, encaissement, remboursement, webhook Stripe, promos, suppression de compte).

## Points d'attention

- **Mot de passe oublié** : le modèle de mail Supabase « Reset password » doit utiliser
  `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery` ; la page `/reinitialiser-mot-de-passe` valide le jeton au moment de l'envoi du formulaire (sinon les antivirus de messagerie grillent le lien).
- **Projet Supabase gratuit** : mis en pause après ~7 jours sans activité. Le workflow GitHub `.github/workflows/supabase-keep-alive.yml` l'interroge tous les 3 jours.
- **Noms de colonnes** : `produits.nbr_clics`, `commandes.total`.
