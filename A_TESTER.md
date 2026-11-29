# À tester — nouvel admin et nouveautés du site

Toujours commencer par **Ctrl + F5** sur www.pc-fumoir.fr. Cochez `[x]` au fur et à mesure.
Si quelque chose ne marche pas : une capture d'écran + ce que vous avez fait, et je corrige.

## 0. Avant de tester (une seule fois)

- [x] Lancer dans Supabase (SQL Editor → New query → Run) le fichier
      `supabase/migrations/20261128_profils_email.sql` → doit afficher « Success »
      (sans lui, les emails des clients n'apparaissent pas dans la fiche client)

## 1. Aujourd'hui (Admin → Aujourd'hui)

- [x] La page s'ouvre en premier quand on clique sur « Admin »
- [x] Les tâches affichées correspondent à la réalité (commandes à valider, messages non lus…)
- [ ] Cliquer sur une tâche mène au bon endroit
- [x] Les 4 chiffres du bas s'affichent (encaissé ce mois, commandes, visiteurs, produits)
- [x] « Statistiques détaillées » ouvre l'ancien tableau de bord

## 2. Produits (Admin → Produits)

- [x] La liste affiche tous vos produits, avec photo, catégorie, prix
- [x] Modifier un **nom** directement dans la liste, puis cliquer ailleurs → enregistré (recharger la page pour vérifier)
- [x] Modifier un **prix** directement dans la liste → enregistré
- [x] **Interrupteur** vert/gris → le produit apparaît / disparaît de la Boutique
- [x] **Glisser une photo** depuis l'Explorateur Windows sur la vignette d'un produit → elle devient la photo principale
- [x] Filtres « En vente / Brouillons / Sans photo » et filtre par catégorie
- [x] Recherche par nom
- [x] Cocher plusieurs produits → barre d'actions : Mettre en vente, Masquer, Ajuster les prix (essayer 10 puis -10), Supprimer
- [x] **Dupliquer** (icône copie) → une copie en brouillon apparaît
- [x] Depuis la Boutique (en admin), le crayon sur une carte produit ouvre bien sa fiche dans l'admin

### Fiche produit (crayon, ou « Nouveau produit »)

- [x] Glisser **plusieurs photos d'un coup** ; changer la photo principale (étoile) ; ajouter une légende ; retirer une photo
- [x] Choisir une **pièce de la bibliothèque** → nom et prix conseillé pré-remplis ; bouton « Appliquer X € »
- [x] Changer de **catégorie** → la partie « Ce que le client pourra choisir » se met à jour (ex : Canard → Figues, Porc → pas de figues)
- [x] « Ajuster pour ce produit uniquement » → cocher/décocher, puis « Revenir au réglage de la catégorie »
- [x] Ajouter une **nouvelle épice depuis la fiche** (taper le nom + Entrée) → créée et cochée
- [x] Allergènes et conservation → visibles ensuite sur la fiche produit de la boutique
- [x] **Ctrl + Entrée** enregistre, **Échap** ferme
- [x] « Enregistrer et créer le suivant » → nouvelle fiche vide qui garde la catégorie
- [x] Les photos s'envoient vite (compressées automatiquement)

### Ajouter depuis la bibliothèque

- [x] Seules les pièces **pas encore en vente** apparaissent (case pour afficher les autres)
- [x] Cocher 2 pièces, ajuster nom/prix → « Créer » → elles arrivent en **brouillon** dans la liste
- [x] Leurs épices/inserts correspondent à leur catégorie

## 3. Épices & inserts (Admin → Épices & inserts)

- [x] Chaque option affiche ses **catégories** (pastilles orange = proposée)
- [x] Cliquer une pastille → message « ajoutée à X produit(s) / retirée de Y » → vérifier sur une fiche produit de la boutique
- [x] Ajouter **plusieurs options d'un coup** (« Thym, Romarin, Laurier »), choisir leurs catégories → Ajouter
- [x] Modifier un nom ou un supplément directement dans la liste
- [x] Œil (masquer) → l'option disparaît de la boutique sans être supprimée
- [x] Supprimer une option de test

## 4. Commandes (Admin → Commandes)

- [ ] Onglets : À valider · À préparer · En préparation · Expédiées · Annulées · Paiement non finalisé (avec compteurs)
- [ ] Ouvrir une commande : produits, **épices ET inserts** choisis, frais, total, adresse ou « retrait sur place »
- [ ] « Fiche de préparation » → l'impression ne montre que cette commande, en noir sur blanc
- [ ] Recherche par nom de client ou n° de commande
- [ ] Supprimer une commande « Paiement non finalisé » (vos tests)
- [ ] **Test complet avec une vraie petite commande** (votre carte, compte client) :
  - [ ] la commande arrive dans « À valider » (+ bandeau « Nouvelle commande payée » si la page est ouverte)
  - [ ] « Valider et encaisser » → passe dans « À préparer » ; le client reçoit l'email
  - [ ] « Commencer la préparation » → « En préparation »
  - [ ] « Marquer comme expédiée / retirée » → « Expédiées »
  - [ ] « Facture » ouvre la facture
  - [ ] « Rembourser » → le client est remboursé, la commande passe en « Annulées »
  - [ ] Variante : une 2e commande → « Refuser » depuis « À valider » → rien n'est prélevé

## 5. Clients (Admin → Clients)

- [x] Liste avec nombre de commandes et total dépensé ; filtres « Ont acheté » / « Bannis » ; recherche
- [x] Ouvrir une fiche : email et téléphone cliquables, adresse
- [x] Écrire une **note privée**, cliquer ailleurs → « Note enregistrée »
- [ ] Ses commandes sont listées ; cliquer sur l'une ouvre Commandes avec la recherche pré-remplie
- [x] Ses messages (s'il a écrit via la page contact) apparaissent
- [x] Bannir / Réactiver (sur un compte de test)

## 6. Messages (Admin → Messages)

- [x] Point orange = non lu ; ouvrir un message le marque lu (la pastille du menu baisse)
- [x] « Répondre » ouvre votre messagerie avec l'adresse et le sujet pré-remplis
- [x] Marquer non lu ; filtre « Non lus seulement » ; supprimer

## 7. Bibliothèque des pièces (Admin → Bibliothèque des pièces)

- [x] Onglet **Pièces** : vos pièces rangées par catégorie, avec « achat moyen » et « prix conseillé »
- [x] Badge vert « en vente » sur les pièces qui ont un produit en vente
- [x] Modifier un nom, une méthode de préparation, un temps de prépa → enregistré (recharger pour vérifier)
- [x] Ouvrir une pièce (flèche) → ses **relevés de prix** ; en ajouter un : taper €/kg + poids → le prix pièce se calcule seul ; Ajouter
- [x] Le prix conseillé de la pièce change après l'ajout du relevé
- [x] Ajouter une pièce (champ en bas de chaque catégorie + Entrée)
- [x] Désactiver une pièce (œil) → elle n'apparaît plus dans « Ajouter depuis la bibliothèque »
- [x] Supprimer une pièce utilisée par un produit → message clair « désactivez-la plutôt »
- [x] Catégories : renommer, cocher/décocher « Viande », monter/descendre (flèches), en ajouter une
- [ ] Onglet **Méthodes de préparation** : modifier un frais (montant, quantité, par pièce / au kg), en ajouter, en supprimer
- [ ] ⚠ **Vérifier vos prix conseillés** : la quantité des frais (ex : sachet × 2) est maintenant comptée,
      elle ne l'était pas avant → certains prix conseillés peuvent monter un peu (vos prix de vente actuels ne changent pas)

## 8. Nouveau : le Catalogue (tout se gère depuis la Bibliothèque)

- [ ] Menu admin : une seule entrée **Catalogue** ; onglets Bibliothèque · Méthodes · Épices & inserts · Frais & marge · Codes promo
- [ ] Recherche + filtres en haut (En vente, Brouillons, Sans photo, Sans produit)
- [ ] **Glisser une photo** sur la vignette d'une ligne → devient la photo du produit (sur une pièce sans produit : crée le brouillon avec la photo)
- [ ] Colonne **Vente** : prix modifiable (rouge si sous le conseillé), interrupteur boutique, crayon → la fiche s'ouvre **sur la même page**
- [ ] **Créer le produit** → brouillon créé au prix conseillé, fiche ouverte ; le bouton devient l'interrupteur « En vente »
- [ ] Flèche d'une pièce → « Produits vendus avec cette pièce » (dupliquer, supprimer, créer une autre version) + détail du calcul + relevés
- [ ] **Aligner les prix** d'une catégorie → liste des changements, puis mise à jour
- [ ] **Nouveau produit** (bouton orange) → fiche vide
- [ ] Fiche produit, « Ce que le client pourra choisir » : une ligne « catégorie Bœuf : 38 épices · 3 inserts » ; **voir / en retirer** ; **Ajouter une épice ou un insert pour ce produit** (chercher, ou créer « pour ce produit seulement ») ; changer de catégorie garde les ajouts/retraits
- [ ] Bouton **Épices & inserts** d'une catégorie → pastilles orange ; en cliquer une → proposée / retirée sur les produits de la catégorie
- [ ] **Produit sans photo** mis en vente → la Boutique, l'accueil et sa fiche montrent l'illustration de sa catégorie avec « Photo à venir »
- [ ] Crayon « Modifier » depuis la Boutique → ouvre la fiche dans la Bibliothèque ; tâches « sans photo / brouillons » de la page Aujourd'hui → Bibliothèque filtrée

## 9. Le reste du site

- [ ] Sur **téléphone** : menu ☰ en haut à gauche, panier en haut à droite, pages lisibles
- [ ] Sur téléphone, l'admin : bouton « Menu admin »
- [ ] Accueil : bande « Fait main · Sur commande · Paiement sécurisé · Expédié sous vide » + 4 produits phares
- [ ] Les confirmations (supprimer, etc.) s'affichent dans une fenêtre au style du site, plus de fenêtre grise
- [ ] Mot de passe oublié → email → nouveau mot de passe (déjà validé, à revérifier une fois)

## Une fois tout validé

- [ ] Me le dire : je supprime les anciennes pages gardées en secours
      (`/admin/produits-liste`, `/admin/produits-ancien`, `/admin/calculateur-ancien`, `/admin/commandes-ancien`, `/admin/historique-ancien`, `/admin/clients-ancien`, `/admin/referentiel-ancien`)
