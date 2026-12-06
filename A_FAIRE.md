# À faire — PC Le Fumoir

Liste de travail personnelle (n'apparaît pas sur le site). Cochez `[x]` au fur et à mesure.
Dernière mise à jour : 6 décembre 2026.

---

## 🔴 Avant de vendre au public

- [ ] **Créer l'entreprise** (micro-entreprise ou autre statut)
- [ ] **Déclaration auprès de la DDPP** (vente de denrées animales) et **plan d'hygiène** qui couvre votre méthode (sel de mer simple, sans nitrite)
- [ ] **Faire valider les durées de conservation (DLC/DDM) en laboratoire** pour les produits que vous vendez — sans ça, ne pas afficher de durée chiffrée
- [ ] **Adhérer à un médiateur de la consommation** (obligatoire pour vendre aux particuliers ; ~50 à 100 €/an)
- [ ] **Remplir `le-fumoir/src/config/entreprise.js`** (SIRET, adresse, email, médiateur, délai de préparation…)
- [ ] **Activer les pages légales** : dans ce même fichier, passer `PAGES_LEGALES_ACTIVES` à `true` (et me demander de les remettre dans le plan du site Google)
- [ ] Faire relire CGV / mentions légales (chambre des métiers, juriste)
- [ ] **Relire `contenu/fiches-produits.md`** (descriptions, allergènes, conservation de chaque produit) puis dire « fiches relues » à Claude, qui remplit toutes les fiches d'un coup

## 🟠 Admin (nouvelle version)

- [x] Lancer `supabase/migrations/20261128_profils_email.sql` dans Supabase (emails des clients dans l'admin)
- [x] Faire les tests de **`A_TESTER.md`** (reste : téléphone, et la partie commandes à la 1re vraie commande)
- [x] Anciennes pages supprimées (29/11) — sauf Commandes, à supprimer après la 1re vraie commande
- [ ] Vérifier la **remise multi-pièces** (Catalogue → Frais & marge) — valeur conseillée = frais de tournée + marge
- [x] Lancer `supabase/migrations/20261128_poids_et_charges.sql` (poids visibles par les clients + charges dans le prix conseillé)
- [x] Lancer `supabase/migrations/20261129_securite_photos_factures.sql` (sécurité des photos produits, factures protégées) puis relancer `supabase/verification_securite.sql` et envoyer le résultat à Claude
- [ ] Catalogue → Frais & marge : cotisations à **0** tant qu'il n'y a pas d'entreprise (à remettre ensuite), choisir la **marge** (15 % conseillé : le temps est déjà payé au taux horaire) → Enregistrer → accepter la mise à jour des prix
- [ ] Ajouter des **relevés de prix** à chaque achat (Bibliothèque → flèche de la pièce) — manquent encore : Poitrine de bœuf, haddock
- [ ] Puis **aligner les prix** : Bibliothèque → bouton « Aligner les prix » de chaque catégorie (la liste s'affiche avant de valider)
- [ ] **Photos** des produits (glisser sur la vignette dans la Bibliothèque) puis allumer les interrupteurs

- [ ] À la **première vraie commande** : vérifier dans Stripe (Développeurs → Webhooks → Événements envoyés) que l'envoi est **vert**, et que la commande apparaît dans Admin → Aujourd'hui

## 🟡 Guide (tutos)

- [x] **Décider : guide gratuit, réservé aux clients ou payant** → réservé aux membres inscrits (gratuit)
- [x] Relire les brouillons dans `le-fumoir/src/guide/textes/` (relus en décembre 2026)
- [x] Maquette de mise en page en ligne
- [x] Lien « Guide » dans le menu, lecture réservée aux membres connectés
- [ ] Faire relire le guide par quelques personnes (elles doivent se créer un compte)
- [ ] Récupérer les **photos et le plan du fumoir** de l'ancien site pour la page « Fabriquer son fumoir »
- [ ] Après la mise en ligne : **désactiver les anciens sites GitHub Pages** (`rickpie.github.io/Fumoir-de-Pierrick` et `…/fumoirdePierrick`) pour ne pas avoir deux versions sur Google
- [ ] ⚠ **Sécher la sciure** : arrêter le micro-ondes « fort et longtemps » (risque d'incendie avec un matériau sec) — la stocker au sec suffit en général

## 🚚 Livraison

- [ ] Décider : **retrait / livraison locale** pour démarrer, puis **Chronofresh** (colis réfrigérés 0-4 °C, sur devis) pour les clients éloignés — Colissimo refuse les denrées périssables
- [ ] Demander un **devis Chronofresh** une fois l'entreprise créée, puis me donner le prix pour la ligne « Livraison »
- [ ] Prévoir l'**emballage isotherme** (boîte + pains de glace) et le couvrir dans le plan d'hygiène (DDPP)

## 🟢 Plus tard

- [ ] **Affiliation** (Amazon Partenaires ou autres) une fois le guide en ligne et visité — puis me donner marques/modèles du matériel pour la page « Mon matériel »
- [ ] **Recherche « Posez votre question »** dans le guide (gratuit)
- [ ] **Assistant IA** sur le site, quand le budget le permettra (branché sur le guide)
- [ ] Emails de commande plus soignés (confirmation, expédition)
- [ ] Photos professionnelles des produits
- [ ] Avis clients
- [ ] Statistiques de visite respectueuses de la vie privée (ex. Plausible)
- [ ] Refonte des pages admin restantes : Frais & suppléments, contenu du site
- [ ] **Choix de la sciure** (décidé le 29/11) :
  - Par défaut : **« Fumage au bois de hêtre »**, affiché sur la fiche produit, le client ne choisit rien
  - Admin → Catalogue → nouvel onglet **Sciures** : hêtre (de base) + ajout d'autres (pommier, cerisier…), chacune avec une **description** (avantages, différences) et un **interrupteur** actif / inactif
  - Dès qu'une autre sciure est activée, le client **choisit** sa sciure sur la fiche produit, avec un petit **(i)** qui affiche la description
  - Le choix suit la commande jusqu'à l'admin (détail de commande, fiche de préparation) — touche au paiement : à tester avec une vraie commande

## ℹ️ À savoir

- Le dépôt GitHub `Rickpie/le-fumoir` est **public** : tout le code et ces fichiers (`A_FAIRE.md`, `A_TESTER.md`, `contenu/`) y sont visibles. Rien de secret dedans, mais vous pouvez le passer en **privé** (GitHub → Settings → Danger Zone → Change visibility) : le site continuera de fonctionner.
- Supabase (offre gratuite) se met en pause après ~7 jours sans activité : un robot GitHub le réveille tous les 3 jours (`.github/workflows/supabase-keep-alive.yml`). Vérifier une fois dans l'onglet **Actions** de GitHub qu'il tourne bien (coche verte).
