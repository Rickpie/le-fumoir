// Lit une étiquette de prix (photo prise en magasin) avec Google Gemini et renvoie les chiffres utiles
// aux relevés de prix d'achat de la Bibliothèque. Réservé à l'admin.
// Secret nécessaire : GEMINI_API_KEY (clé gratuite sur aistudio.google.com). Facultatif : GEMINI_MODEL.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const reponse = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

const CONSIGNE = `Tu lis une étiquette de prix photographiée dans un supermarché ou une boucherie en France.
Réponds UNIQUEMENT avec un objet JSON, sans texte autour, de la forme :
{"produit": string, "marque": string|null, "prix": number|null, "prix_kg": number|null, "quantite": number|null, "unite": "g"|"ml"|null, "promo": boolean, "lisible": boolean}
- "produit" : le nom du produit tel qu'écrit (ex : "Magret de canard").
- "prix" : le prix payé pour l'article (en euros).
- "prix_kg" : le prix au kilo, ou au litre pour un liquide (en euros).
- "quantite" : le poids en grammes, ou le volume en millilitres pour un liquide (convertis : 1,2 kg = 1200, 75 cl = 750).
- Si une promotion est affichée, donne le prix et le prix au kilo PROMOTIONNELS et mets "promo": true.
- Mets null pour toute valeur absente ou illisible ; ne devine jamais un chiffre.
- "lisible" : false si l'étiquette n'est pas exploitable.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // Admin uniquement
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    const { data: { user } } = token ? await supabase.auth.getUser(token) : { data: { user: null } }
    if (!user) return reponse({ error: 'Connexion requise' }, 401)
    const { data: profil } = await supabase.from('profils').select('role').eq('id', user.id).single()
    if (profil?.role !== 'admin') return reponse({ error: 'Accès refusé' }, 403)

    const cle = Deno.env.get('GEMINI_API_KEY')
    if (!cle) return reponse({ error: "Clé Gemini absente : lancez « npx supabase secrets set GEMINI_API_KEY=… »" }, 500)
    // Modèles essayés dans l'ordre (Google renomme régulièrement ses modèles) : le secret GEMINI_MODEL s'il existe,
    // puis l'alias « dernier modèle rapide », puis des noms connus
    // Modèles « lite » stables d'abord : rapides, moins saturés, largement suffisants pour lire des chiffres
    const modeles = [Deno.env.get('GEMINI_MODEL'), 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].filter(Boolean) as string[]

    const { image, type } = await req.json() // image : contenu base64 (sans en-tête data:)
    if (typeof image !== 'string' || image.length < 100) return reponse({ error: 'Image manquante' }, 400)
    if (image.length > 8_000_000) return reponse({ error: 'Image trop lourde' }, 413)

    let appel: Response | null = null
    let resultat: any = null
    for (const modele of modeles) {
      appel = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent?key=${cle}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: CONSIGNE }, { inline_data: { mime_type: type || 'image/jpeg', data: image } }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0 },
        }),
      })
      resultat = await appel.json()
      // Modèle introuvable (404) ou surchargé (503 / 429) : on essaie le suivant
      if (![404, 429, 503].includes(appel.status)) break
    }
    if (!appel) return reponse({ error: 'Aucun modèle Gemini disponible' }, 502)
    if (!appel.ok) {
      const message = resultat?.error?.message || `Erreur Gemini ${appel.status}`
      const surcharge = appel.status === 429 || appel.status === 503
      return reponse({ error: surcharge ? 'Google est surchargé ou la limite gratuite est atteinte : patientez une minute, la lecture reprend.' : message }, 502)
    }

    const texte = resultat?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || ''
    let lu: Record<string, unknown>
    try {
      lu = JSON.parse(texte.replace(/^```(json)?|```$/g, '').trim())
    } catch {
      return reponse({ error: 'Étiquette illisible', brut: texte.slice(0, 300) }, 422)
    }

    const nombre = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null)
    return reponse({
      produit: typeof lu.produit === 'string' ? lu.produit : '',
      marque: typeof lu.marque === 'string' ? lu.marque : null,
      prix: nombre(lu.prix),
      prix_kg: nombre(lu.prix_kg),
      quantite: nombre(lu.quantite),
      unite: lu.unite === 'ml' ? 'ml' : lu.unite === 'g' ? 'g' : null,
      promo: lu.promo === true,
      lisible: lu.lisible !== false,
    })
  } catch (e) {
    return reponse({ error: e instanceof Error ? e.message : String(e) }, 500)
  }
})
