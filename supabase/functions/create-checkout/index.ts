import Stripe from 'npm:stripe'
import { createClient } from 'npm:@supabase/supabase-js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })

  try {
    // Verify the user is authenticated
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: CORS })

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (authError || !user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: CORS })

    const { service_id, service_name } = await req.json()

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })

    // Create a pending boost record
    const { data: boost, error: boostErr } = await supabase.from('boosts').insert({
      user_id: user.id,
      service_id: service_id || null,
      status: 'pending',
      amount_ils: 19
    }).select().single()

    if (boostErr) throw boostErr

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'ils',
          product_data: {
            name: `Boost: ${service_name || 'My Skill'}`,
            description: 'Your skill appears at the top of the feed for 7 days'
          },
          unit_amount: 1900, // ₪19 in agorot
        },
        quantity: 1
      }],
      mode: 'payment',
      success_url: `https://shalevgafko.github.io/switch-app/?boost=success`,
      cancel_url: `https://shalevgafko.github.io/switch-app/`,
      metadata: {
        boost_id: boost.id,
        user_id: user.id,
        service_id: service_id || ''
      },
      locale: 'he'
    })

    // Store session ID on the boost record
    await supabase.from('boosts').update({ stripe_session_id: session.id }).eq('id', boost.id)

    return new Response(JSON.stringify({ url: session.url }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: CORS })
  }
})
