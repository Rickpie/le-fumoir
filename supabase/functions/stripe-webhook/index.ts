import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno&no-check'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

async function envoyerEmail(to: string, subject: string, html: string) {
  const resendKey = Deno.env.get('RESEND_API_KEY')
  if (!resendKey) return
  const fromEmail = Deno.env.get('FROM_EMAIL') || 'onboarding@resend.dev'
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: `Le Fumoir <${fromEmail}>`, to, subject, html }),
    })
  } catch (e) {
    console.error('Erreur envoi email:', e)
  }
}

Deno.serve(async (req) => {
  const signature = req.headers.get('stripe-signature')
  const body = await req.text()

  if (!signature) return new Response('Signature manquante', { status: 400 })

  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
    apiVersion: '2024-06-20',
    httpClient: Stripe.createFetchHttpClient(),
  })

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, Deno.env.get('STRIPE_WEBHOOK_SECRET')!)
  } catch (err: any) {
    console.error('Webhook signature invalide:', err.message)
    return new Response(`Webhook Error: ${err.message}`, { status: 400 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const email = session.customer_email ?? session.metadata?.email ?? ''

    const commandeId = session.metadata?.commande_id
    if (commandeId) {
      const paymentIntentId = typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id ?? null

      const { data: misesAJour } = await supabase.from('commandes')
        .update({
          statut: 'autorisee',
          stripe_session_id: session.id,
          stripe_payment_intent_id: paymentIntentId,
        })
        .eq('id', commandeId)
        .eq('statut', 'en_attente') // un événement renvoyé en double ne fait jamais reculer une commande
        .select('id')

      console.log(`Commande ${commandeId} autorisée (paiement non encore encaissé)`)

      // Code promo saisi par le client sur la page Stripe : on l'ajoute à la commande pour que
      // le total (factures, encaissement) corresponde exactement au montant autorisé
      if (misesAJour?.length && typeof session.amount_total === 'number') {
        const { data: cmd } = await supabase.from('commandes').select('lignes, total').eq('id', commandeId).single()
        const totalPaye = Math.round(session.amount_total) / 100
        const ecart = Math.round(((parseFloat(cmd?.total) || 0) - totalPaye) * 100) / 100
        if (cmd && ecart > 0) {
          await supabase.from('commandes').update({
            total: totalPaye,
            lignes: [...(cmd.lignes || []), { type: 'remise', nom: 'Code promo', prix_unitaire: -ecart, quantite: 1 }],
          }).eq('id', commandeId)
        }
      }

      // E-mail seulement si la commande vient vraiment de passer « payée » (pas pour un événement en double)
      if (email && misesAJour?.length) {
        // Joindre le guide de séchage à toutes les commandes
        let guideHtml = ''
        const { data: guide } = await supabase
          .from('doc_sechage').select('contenu').limit(1).single()
        if (guide?.contenu?.trim()) {
          guideHtml = `
            <div style="margin-top:32px;padding-top:24px;border-top:1px solid #e8e0d0">
              <h2 style="color:#4A3820;font-size:16px;margin-bottom:8px">📄 Votre guide de séchage</h2>
              <p style="color:#666;font-size:0.9em;margin-bottom:16px">
                Vous recevrez votre pièce assaisonnée, prête à affiner chez vous. Voici le guide complet pour réussir votre séchage :
              </p>
              <div style="font-family:Georgia,serif;color:#2a2a2a;font-size:13px;line-height:1.7">
                ${guide.contenu}
              </div>
            </div>`
        }

        await envoyerEmail(
          email,
          'Votre commande Le Fumoir est bien reçue',
          `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#fff">
            <h2 style="color:#4A3820;margin-bottom:4px">Commande reçue ✅</h2>
            <p style="color:#666;margin-top:0">Merci ! Votre commande a bien été reçue et votre paiement est pré-autorisé.</p>
            <p style="color:#666">Votre carte <strong>ne sera débitée qu'à la validation</strong> de votre commande par notre équipe (sous 48h).</p>
            <p style="color:#666;font-size:0.85em;margin-top:24px">Pour toute question : <a href="mailto:pc.lefumoir@gmail.com" style="color:#4A3820">pc.lefumoir@gmail.com</a></p>
            ${guideHtml}
          </div>`
        )
      }
    }
  }

  // Session expirée → annuler
  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session
    const commandeId = session.metadata?.commande_id
    if (commandeId) {
      await supabase.from('commandes').update({ statut: 'annulee' }).eq('id', commandeId).eq('statut', 'en_attente')
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
