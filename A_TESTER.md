# À tester — nouvel admin et nouveautés du site

Toujours commencer par **Ctrl + F5** sur www.pc-fumoir.fr. Cochez `[x]` au fur et à mesure.
Si quelque chose ne marche pas : une capture d'écran + ce que vous avez fait, et je corrige.

> Liste revue le 29/11 après la refonte du Catalogue : les produits se gèrent désormais
> **depuis la Bibliothèque**. Ce qui avait été validé et n'a pas changé reste coché.

## 1. Aujourd'hui (Admin → Aujourd'hui)

- [x] La page s'ouvre en premier ; tâches justes ; 4 chiffres du bas ; « Statistiques détaillées »
- [x] Tâche « sans photo » → ouvre la **Bibliothèque filtrée « À compléter »** ; tâche « brouillons » → filtre « Brouillons »

## 2. Catalogue → Bibliothèque (la page centrale)

### La page
- [x] Menu admin : une seule entrée **Catalogue** ; onglets Bibliothèque · Méthodes de préparation · Épices & inserts · Frais & marge · Codes promo
- [x] Une ligne par pièce : photo, pièce, méthode, prépa, achat moyen (« 7,46 € / pièce » + « €/kg × poids »), prix conseillé, **prix en boutique**, **en vente**
- [x] **Recherche** (pièce ou produit) et **filtres** : Tout · En vente · Brouillons (y compris les pièces jamais mises en vente) · À compléter (les chiffres sont justes)

### Gérer un produit sans quitter la page
- [x] Sous le nom de chaque produit : « à compléter : photo, description » (orange, clic → fiche) ou « ✓ fiche complète » (vert) ; filtre **À compléter**
- [x] **Prix en boutique** : cliquer dessus, changer, Entrée → enregistré ; dessous « = conseillé », « −3 € / conseillé » (rouge) ou « +2 € / conseillé »
- [x] Interrupteur **En vente** → le produit apparaît / disparaît de la Boutique (refusé si le prix est à 0)
- [x] **Glisser une photo** sur la vignette (ou cliquer dessus) → devient la photo principale du produit
- [x] Crayon → la **fiche produit s'ouvre sur la même page** ; Enregistrer → la ligne est à jour
- [x] Pièce jamais mise en vente : **allumer son interrupteur** → mise en vente au prix conseillé (illustration) ; refusé s'il n'y a pas de relevé de prix
- [x] Pièce jamais mise en vente : **crayon** → fiche créée en brouillon et ouverte
- [x] Glisser une photo sur la vignette d'une pièce jamais mise en vente → brouillon créé directement avec la photo
- [x] En bas de chaque catégorie : **+ Nouvelle pièce…** (nom + Entrée) → la pièce est créée dans cette catégorie ; en haut : **+ Nouvelle catégorie** → ajoutée en bas de la liste
- [x] Fiche produit, liste Catégorie → **+ Nouvelle catégorie…** → créée et choisie
- [x] Flèche d'une pièce → bloc « **Produits vendus avec cette pièce** » : dupliquer (copie en brouillon, affichée sous la ligne de la pièce), supprimer
- [x] Un produit relié à aucune pièce apparaît dans le bloc « **Produits à relier** » en bas

### Les pièces et le prix conseillé
- [x] Modifier nom / méthode / temps de prépa ; désactiver (œil)
- [x] Relevés de prix (€/kg + poids → prix pièce calculé) ; le prix conseillé change
- [x] Supprimer une pièce : en vente → refusé (« éteignez son interrupteur ») ; fiche en brouillon → confirmation puis pièce + fiche supprimées
- [x] Flèche d'une pièce → **Détail du prix conseillé** (matière, chaque frais avec « × 2 », tournée, main-d'œuvre, marge, charges) ; cliquer le prix conseillé ouvre aussi ce détail
- [x] Flèche d'une pièce → **Catégorie de la pièce** : la changer → la pièce **et son produit** passent dans l'autre bloc
- [x] Fiche produit : changer la **Catégorie** puis Enregistrer → la ligne (pièce + produit) passe dans la nouvelle catégorie, la pièce reste reliée

### Les catégories
- [x] Renommer, monter/descendre (= ordre dans la Boutique), ajouter, supprimer une catégorie vide
- [x] Case **« Avertir : perte au séchage »** → la phrase « perd environ 30 % de son poids » apparaît / disparaît sur les produits de la catégorie en boutique
- [x] Bouton **Épices & inserts** d'une catégorie → pastilles (orange = proposée) ; en cliquer une → ajoutée / retirée sur les produits **de cette catégorie seulement**
- [x] **Aligner les prix** → liste des changements, confirmer → les prix en boutique = prix conseillés

## 3. Fiche produit (crayon)

- [x] Photos (plusieurs d'un coup, étoile = principale, légende, retirer) ; envoi rapide
- [x] Pièce de la bibliothèque → nom et prix conseillé pré-remplis ; « Appliquer X € »
- [x] Allergènes et conservation visibles en boutique ; Ctrl + Entrée / Échap
- [x] Brouillon : « Enregistrer en brouillon » ; prix obligatoire seulement pour mettre en vente ; fermer sans enregistrer → confirmation
- [x] « Ce que le client pourra choisir » : une ligne « catégorie Bœuf : 38 épice(s) · 3 insert(s) » ; **voir / en retirer** → cliquer une épice la retire pour ce produit (barrée, ↺ pour la remettre)
- [x] **Ajouter une épice ou un insert pour ce produit** : chercher (ex : figue) → cliquer → apparaît dans « En plus »
- [x] Taper un nom qui n'existe pas → **Créer et ajouter** (insert : avec son **supplément**) → proposé sur ce produit seulement ; fiche fermée **sans enregistrer** → l'option créée disparaît
- [x] Changer la catégorie du produit → les épices suivent la nouvelle catégorie, vos ajouts / retraits restent ; « Tout remettre comme la catégorie »
- [x] **Catalogue → Conservation** : modèles (Viande, Poisson…) ; modifier un texte, en ajouter, en supprimer
- [x] Fiche produit : liste **Conservation** (modèle ou texte par défaut, aperçu dessous) → en boutique, la fiche affiche ce texte
- [x] Après enregistrement, la fiche produit de la **boutique** propose bien ces épices / inserts

## 4. Les autres onglets du Catalogue (réglages)

- [x] **Méthodes de préparation** : modifier un frais (montant, quantité, par pièce / au kg), en ajouter, en supprimer → les prix conseillés de la Bibliothèque bougent
- [x] **Épices & inserts**, chaque insert : **Achat** (€) et **Temps** (min) → « conseillé X € » ; **Appliquer** → le supplément prend ce prix (après le SQL `20261129_inserts_cout_temps.sql`)
- [x] **Épices & inserts** : catégories en pastilles, ajout de plusieurs d'un coup, modifier, masquer (œil), supprimer
- [x] **Frais & marge** : changer la marge → les prix conseillés de la Bibliothèque changent (remettez ensuite la vraie valeur)
- [x] **Codes promo** : la page s'ouvre comme avant

## 5. Côté client (Boutique)

- [x] Un produit **sans photo** mis en vente → Boutique, produits phares de l'accueil et fiche produit montrent l'**illustration** de sa catégorie (vache, cochon, canard, poisson, bocal) + « Photo à venir »
- [x] Bibliothèque : **vignette à gauche du nom de chaque catégorie** → glisser une image → elle remplace le dessin sur les produits sans photo de la catégorie (boutique) ; le **×** rouge revient au dessin par défaut
- [x] En admin, le crayon « Modifier » d'une carte Boutique (ou de la fiche produit) → ouvre la fiche dans la Bibliothèque
- [x] L'ordre des catégories en Boutique suit les flèches de la Bibliothèque

## 6. Commandes (à faire avec la 1re vraie commande)

- [ ] Onglets avec compteurs ; ouvrir une commande (produits, épices ET inserts, frais, total, adresse / retrait)
- [ ] « Fiche de préparation » (impression noir sur blanc, cette commande seulement) ; recherche ; supprimer un « Paiement non finalisé »
- [ ] Vraie commande : arrive « À valider » → « Valider et encaisser » (email client) → « En préparation » → « Expédiée » → Facture
- [ ] « Rembourser » → remboursé, passe en « Annulées » ; variante « Refuser » → rien n'est prélevé
- [ ] Webhook Stripe : la livraison apparaît en vert dans Stripe (Développeurs → Webhooks)

## 7. Clients et Messages

- [x] Clients : liste, filtres, recherche, fiche (email, téléphone, adresse), note privée, messages, bannir / réactiver (message « compte suspendu »)
- [ ] Clients : ses commandes listées ; cliquer → Commandes avec la recherche pré-remplie (avec la 1re vraie commande)
- [x] Messages : non lu / lu, pastille du menu, Répondre, marquer non lu, filtre, supprimer

## 8. Le reste du site

- [ ] Sur **téléphone** : menu ☰, panier en haut à droite, pages lisibles ; admin : bouton « Menu admin », Bibliothèque utilisable
- [x] Accueil : bande « Fait main · Sur commande · Paiement sécurisé · Expédié sous vide » + 4 produits phares
- [x] Les confirmations s'affichent dans une fenêtre au style du site
- [x] Mot de passe oublié → email → nouveau mot de passe
- [x] Guide : réservé aux membres (déconnecté → invitation à créer un compte)

## 9. Après l'audit de sécurité du 03/12 (une fois le SQL lancé et les fonctions redéployées)

- [ ] **Clients** : ouvrir le client qui avait une note privée → la note est toujours là ; en modifier une → « Note enregistrée »
- [ ] **Contact** (en navigation privée) : envoyer un message → il arrive dans Messages ; en envoyer 4 de suite avec la même adresse → le 4e est refusé avec un message clair
- [ ] **Inscription** : le mot de passe demande 8 caractères minimum
- [ ] **Mon profil** (compte client) : recharger la page (F5) → les champs sont remplis ; modifier, enregistrer, changer de page puis revenir → la modification est là
- [ ] **Fiche produit** : choisir une épice → elle n'est plus proposée dans la 2e liste
- [ ] **Panier** : changer le prix d'un produit qui est dans le panier → en rouvrant le panier, le nouveau prix s'affiche
- [ ] **Codes promo** (1re vraie commande avec un code) : sur la page Stripe, lien « Ajouter un code promotionnel » ; après paiement, la commande affiche la ligne « Code promo » et le bon total
- [ ] **Guide de séchage / Accueil / FAQ** : le texte s'affiche comme avant (mise en forme, images, liens)

## 10. Après la grande purge du 06/12

- [x] **Thème** : choisir « Clair » dans le menu, recharger la page (F5) → le site reste en clair (avant, il repassait en sombre)
- [x] Thèmes clair et confort : parcourir l'admin (Factures, Guide de séchage, Bibliothèque, Frais & marge) → tout est lisible (vérifié par Claude le 06/12)
- [ ] **Facture** : « Imprimer / PDF » → seule la facture s'imprime (sans le menu) ; une nouvelle facture prend le numéro suivant de l'année (FAC-2026-00X)
- [ ] **Factures** : les pastilles de statut sont colorées
- [x] **Statistiques** (Admin → Réglages) : visites, boutique, produits les plus consultés
- [x] Montants affichés à la française partout : « 12,50 € »
- [ ] Formulaires (connexion, inscription, contact, profil) : cliquer sur un libellé place le curseur dans le champ
- [ ] Messages : « Répondre » ouvre la messagerie
- [ ] Frais & marge : supprimer un frais demande confirmation

## 11. Comptabilité (une fois `supabase/migrations/20261206_comptabilite.sql` lancé)

- [ ] Admin → Réglages → **Comptabilité** s'ouvre sans le message « pas encore installée »
- [ ] **Registre des achats** : ajouter un achat avec une photo de ticket → il apparaît, le trombone ouvre la photo
- [ ] Modifier puis supprimer cet achat (confirmation demandée)
- [ ] **Livre des recettes** : ajouter une vente hors site (ex. espèces) → elle apparaît, avec le total du trimestre
- [ ] « Télécharger pour Excel » : le fichier s'ouvre dans Excel avec les accents et les montants corrects
- [ ] Après la 1re vraie commande encaissée : elle apparaît seule dans le livre des recettes, avec son n° de facture
- [ ] **Synthèse** : les totaux par mois et par trimestre correspondent aux registres

Une fois `supabase/migrations/20261206_factures_hors_site.sql` lancé :
- [ ] Livre des recettes → vente hors site → « Faire une facture » : client, montant et « Réglée en espèces le … » sont préremplis ; le n° de facture apparaît ensuite dans le livre
- [ ] Une vente qui a une facture ne peut plus être supprimée (message clair)
- [ ] Factures → « + Nouvelle facture » : facture vierge avec le numéro suivant, qui apparaît dans « Factures hors site »
- [ ] Client pro : SIREN, adresse de livraison, date de vente, échéance et « Opération : Livraison de biens » apparaissent sur l'aperçu
- [ ] **Sur le téléphone** : Nouvelle facture → « Payée le … » → la vente apparaît dans le livre des recettes
- [ ] **Sur le téléphone** : « Envoyer (PDF) » ouvre le menu Partager avec le PDF joint (si « PDF prêt : envoyer » s'affiche, appuyer dessus)

## Une fois tout validé

- [x] Anciennes pages supprimées le 29/11 (produits, calculateur, bibliothèque, clients)
- [ ] Après la 1re vraie commande : me le dire → je supprime aussi `/admin/commandes-ancien` et `/admin/historique-ancien`
