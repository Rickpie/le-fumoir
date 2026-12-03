import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno&no-check'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { enTetesCors } from '../_shared/securite.ts'


// Règles de prix — doivent rester identiques à celles de la fiche produit (ProduitDetail.jsx)
const SUPPLEMENT_EPICE = 0.2 // par épice au-delà de la première
const QUANTITE_MAX = 50
const ARTICLES_MAX = 50

// Seules ces adresses peuvent servir de retour après paiement
const SITES_AUTORISES = ['https://www.pc-fumoir.fr', 'https://pc-fumoir.fr', 'http://localhost:5173']
const SITE_PAR_DEFAUT = 'https://www.pc-fumoir.fr'

const arrondi = (n: number) => Math.round(n * 100) / 100


class ErreurPanier extends Error {}

Deno.serve(async (req) => {
  const corsHeaders = enTetesCors(req)
  const reponse = (corps: unknown, status = 200) =>
    new Response(JSON.stringify(corps), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
      apiVersion: '2024-06-20',
      httpClient: Stripe.createFetchHttpClient(),
    })

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Client connecté obligatoire
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    const { data: { user } } = token ? await supabase.auth.getUser(token) : { data: { user: null } }
    if (!user) return reponse({ error: 'Connexion requise' }, 401)
    const { data: profilClient } = await supabase.from('profils').select('banni').eq('id', user.id).maybeSingle()
    if (profilClient?.banni) return reponse({ error: 'Ce compte a été suspendu.' }, 403)

    // Anti-abus : 5 tentatives de paiement par heure et par compte au maximum
    const ilYaUneHeure = new Date(Date.now() - 3600_000).toISOString()
    const { count: tentatives } = await supabase.from('commandes').select('id', { count: 'exact', head: true })
      .eq('profil_id', user.id).eq('statut', 'en_attente').gte('created_at', ilYaUneHeure)
    if ((tentatives || 0) >= 5) return reponse({ error: 'Trop de tentatives de paiement : réessayez dans une heure.' }, 429)

    const { items, modeRetrait: modeDemande, siteUrl: siteDemande } = await req.json()
    const modeRetrait = modeDemande === 'sur_place' ? 'sur_place' : 'livraison'
    const siteUrl = SITES_AUTORISES.includes(siteDemande) ? siteDemande : SITE_PAR_DEFAUT

    if (!Array.isArray(items) || items.length === 0 || items.length > ARTICLES_MAX) {
      throw new ErreurPanier('Panier vide ou invalide')
    }

    // ── Données de référence : tout vient de la base, rien du navigateur ──
    const idsProduits = [...new Set(items.map((i: any) => String(i.produit_id)))]
    const [{ data: produits }, { data: liensEpices }, { data: liensInserts }, { data: config }, { data: formatsRef }] = await Promise.all([
      supabase.from('produits').select('id, nom, prix, photo_url, visible, morceau_id, categories(accompagnement)').in('id', idsProduits),
      supabase.from('produit_epices').select('produit_id, epices:epice_id (id, nom, visible)').in('produit_id', idsProduits),
      supabase.from('produit_inserts').select('produit_id, inserts:insert_id (id, nom, prix_supplement, visible)').in('produit_id', idsProduits),
      supabase.from('config_calculateur').select('type, cle, label, valeur').in('type', ['commande', 'remise']).order('ordre'),
      // Contenances (ex : 250 ml / 1 L) : le prix vient du format choisi
      supabase.from('produit_formats').select('id, produit_id, nom, prix').in('produit_id', idsProduits),
    ])

    // Pièces fumées d'avance (huile, sel…) : hors prix dégressif
    const idsPieces = [...new Set((produits || []).map(p => p.morceau_id).filter(Boolean))]
    const { data: piecesRef } = idsPieces.length
      ? await supabase.from('morceaux').select('id, fume_avance').in('id', idsPieces)
      : { data: [] }
    const piecesAvance = new Set((piecesRef || []).filter(m => m.fume_avance).map(m => m.id))

    const produitParId = new Map((produits || []).filter(p => p.visible).map(p => [p.id, p]))
    const epicesAutorisees = (produitId: string) =>
      new Map((liensEpices || []).filter(l => l.produit_id === produitId && l.epices?.visible).map(l => [l.epices.id, l.epices]))
    const insertsAutorises = (produitId: string) =>
      new Map((liensInserts || []).filter(l => l.produit_id === produitId && l.inserts?.visible).map(l => [l.inserts.id, l.inserts]))

    // ── Lignes produits, prix recalculés ──
    const lignes = items.map((item: any) => {
      const produit = produitParId.get(String(item.produit_id))
      if (!produit) throw new ErreurPanier("Un produit du panier n'est plus disponible")

      const quantite = Number(item.quantite)
      if (!Number.isInteger(quantite) || quantite < 1 || quantite > QUANTITE_MAX) {
        throw new ErreurPanier('Quantité invalide')
      }

      const epicesOk = epicesAutorisees(produit.id)
      const idsEpices = [...new Set((Array.isArray(item.epices) ? item.epices : []).map((e: any) => e?.id))]
      const epices = idsEpices.map(id => {
        const ref = epicesOk.get(id)
        if (!ref) throw new ErreurPanier(`Une épice choisie pour « ${produit.nom} » n'est plus disponible`)
        return { id: ref.id, nom: ref.nom }
      })

      const insertsOk = insertsAutorises(produit.id)
      const idsInserts = [...new Set((Array.isArray(item.inserts) ? item.inserts : []).map((i: any) => i?.id))]
      const inserts = idsInserts.map(id => {
        const ref = insertsOk.get(id)
        if (!ref) throw new ErreurPanier(`Un insert choisi pour « ${produit.nom} » n'est plus disponible`)
        return { id: ref.id, nom: ref.nom, prix_supplement: parseFloat(ref.prix_supplement) || 0 }
      })

      // Produit vendu en plusieurs contenances : le format choisi doit appartenir au produit
      const formatsDuProduit = (formatsRef || []).filter(f => f.produit_id === produit.id)
      const format = formatsDuProduit.length ? formatsDuProduit.find(f => f.id === item.format_id) : null
      if (formatsDuProduit.length && !format) throw new ErreurPanier(`Choisissez une contenance pour « ${produit.nom} »`)

      const prixUnitaire = arrondi(
        (parseFloat(format ? format.prix : produit.prix) || 0)
        + Math.max(0, epices.length - 1) * SUPPLEMENT_EPICE
        + inserts.reduce((s, i) => s + i.prix_supplement, 0)
      )

      return {
        produit_id: produit.id,
        nom: format ? `${produit.nom} — ${format.nom}` : produit.nom,
        ...(format ? { format: { id: format.id, nom: format.nom } } : {}),
        photo_url: produit.photo_url || null,
        prix_unitaire: prixUnitaire,
        quantite,
        epices,
        inserts,
        // Accompagnement (huile, sel…) ou pièce fumée d'avance : hors prix dégressif
        accompagnement: !!produit.categories?.accompagnement,
        hors_remise: piecesAvance.has(produit.morceau_id) || !!produit.categories?.accompagnement,
      }
    })

    // Les accompagnements sont fumés avec une pièce de viande ou de poisson : jamais commandés seuls
    if (lignes.every(l => l.accompagnement)) {
      throw new ErreurPanier('Les huiles et sels fumés se commandent avec au moins une pièce de viande ou de poisson')
    }

    // ── Frais de commande (livraison), depuis la configuration ──
    // Les frais de tournée ne sont PAS facturés en plus : ils sont déjà répartis dans le prix des produits.
    const frais = [
      ...(modeRetrait === 'sur_place' ? [] : (config || [])
        .filter(c => c.type === 'commande' && parseFloat(c.valeur) > 0)
        .map(c => ({ label: c.label, valeur: arrondi(parseFloat(c.valeur)) }))),
    ]

    // ── Prix dégressif : remise par pièce supplémentaire (même règle que src/utils/remise.js) ──
    const totalProduits = arrondi(lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0))
    // Seules les pièces fumées à la commande partagent une tournée : les produits fumés d'avance ne comptent pas
    const lignesRemise = lignes.filter(l => !l.hors_remise)
    const totalRemisable = arrondi(lignesRemise.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0))
    const nbPieces = lignesRemise.reduce((s, l) => s + l.quantite, 0)
    const remiseParPiece = parseFloat((config || []).find(c => c.cle === 'remise_piece_supplementaire')?.valeur) || 0
    const remise = nbPieces > 1 && remiseParPiece > 0
      ? arrondi(Math.min((nbPieces - 1) * remiseParPiece, totalRemisable))
      : 0

    const total = arrondi(totalProduits - remise + frais.reduce((s, f) => s + f.valeur, 0))

    // ── Adresse de livraison depuis le profil ──
    let adresseLivraison: string | null = null
    if (modeRetrait === 'sur_place') {
      adresseLivraison = 'Récupération sur place'
    } else {
      const { data: profil } = await supabase
        .from('profils').select('prenom, nom, adresse, code_postal').eq('id', user.id).single()
      if (profil?.adresse) {
        const nomComplet = [profil.prenom, profil.nom].filter(Boolean).join(' ')
        adresseLivraison = [nomComplet, profil.adresse, profil.code_postal].filter(Boolean).join(' — ')
      }
    }

    // ── Commande en base (en attente de paiement) ──
    const { data: commande, error: commandeError } = await supabase
      .from('commandes')
      .insert({
        profil_id: user.id,
        lignes: [
          ...lignes,
          ...(remise > 0 ? [{ type: 'remise', nom: `Remise multi-pièces (${nbPieces - 1} × ${remiseParPiece.toFixed(2)} €)`, prix_unitaire: -remise, quantite: 1 }] : []),
          ...frais.map(f => ({ type: 'frais', nom: f.label, prix_unitaire: f.valeur, quantite: 1 })),
        ],
        total,
        statut: 'en_attente',
        adresse_livraison: adresseLivraison,
      })
      .select()
      .single()

    if (commandeError || !commande) {
      throw new Error('Impossible de créer la commande en base : ' + (commandeError?.message ?? 'données nulles'))
    }

    // Stripe n'accepte pas de ligne négative : la remise passe par un coupon à usage unique.
    // Stripe n'accepte qu'une réduction par paiement : sans remise multi-pièces, le client peut saisir un code promo
    // (créé dans Catalogue → Codes promo) ; le webhook l'enregistre ensuite dans la commande.
    const coupon = remise > 0
      ? await stripe.coupons.create({ amount_off: Math.round(remise * 100), currency: 'eur', duration: 'once', name: 'Remise multi-pièces', max_redemptions: 1 })
      : null

    // ── Session Stripe (capture manuelle : l'admin encaisse après validation) ──
    const session = await stripe.checkout.sessions.create({
      ...(coupon ? { discounts: [{ coupon: coupon.id }] } : { allow_promotion_codes: true }),
      payment_method_types: ['card'],
      line_items: [
        ...lignes.map(l => ({
          price_data: {
            currency: 'eur',
            product_data: { name: l.nom, ...(l.photo_url ? { images: [l.photo_url] } : {}) },
            unit_amount: Math.round(l.prix_unitaire * 100),
          },
          quantity: l.quantite,
        })),
        ...frais.map(f => ({
          price_data: {
            currency: 'eur',
            product_data: { name: f.label },
            unit_amount: Math.round(f.valeur * 100),
          },
          quantity: 1,
        })),
      ],
      mode: 'payment',
      payment_intent_data: { capture_method: 'manual' },
      success_url: `${siteUrl}/paiement-succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/paiement-annule`,
      customer_email: user.email ?? undefined,
      locale: 'fr',
      metadata: { commande_id: commande.id, user_id: user.id },
    })

    await supabase.from('commandes').update({ stripe_session_id: session.id }).eq('id', commande.id)

    return reponse({ url: session.url })

  } catch (error: any) {
    if (error instanceof ErreurPanier) {
      return reponse({ error: error.message }, 400)
    }
    console.error('Erreur creer-session-paiement:', error)
    return reponse({ error: 'Erreur lors de la création du paiement' }, 500)
  }
})
