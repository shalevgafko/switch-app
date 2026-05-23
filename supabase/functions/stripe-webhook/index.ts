import Stripe from 'npm:stripe'
import { createClient } from 'npm:@supabase/supabase-js'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!
  const signature = req.headers.get('stripe-signature')!
  const body = await req.text()

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret)
  } catch (e) {
    return new Response(`Webhook signature invalid: ${e.message}`, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const { boost_id, user_id, service_id } = session.metadata || {}
    if (!boost_id) return new Response('ok', { headers: CORS })

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const now = new Date()
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) // 7 days

    await supabase.from('boosts').update({
      status: 'active',
      stripe_payment_id: session.payment_intent as string,
      started_at: now.toISOString(),
      expires_at: expires.toISOString()
    }).eq('id', boost_id)

    // Notify the user their boost is live
    if (user_id) {
      await supabase.from('notifications').insert({
        user_id,
        type: 'boost_active',
        title: 'Your boost is live!',
        body: 'Your skill is now at the top of the feed for 7 days.'
      })
    }
  }

  return new Response(JSON.stringify({ received: true }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
})
