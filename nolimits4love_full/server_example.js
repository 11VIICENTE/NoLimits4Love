
// server_example.js
// Ejemplo básico de backend en Node.js/Express para crear sesiones de Stripe Checkout y recibir webhooks.
// Requiere: npm install express stripe body-parser
const express = require('express');
const app = express();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_YOUR_SECRET');
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_YOUR_SECRET';
app.use(express.json());

// Productos simulados (id -> precio en euros)
const PRODUCTS = {
  pack30: {amount: 0.99, pts: 30},
  pack100: {amount: 2.99, pts: 100}
};

app.post('/create-checkout-session', async (req, res) => {
  const {productId, user} = req.body;
  if(!PRODUCTS[productId]) return res.status(400).json({error:'Producto no encontrado'});
  const product = PRODUCTS[productId];
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'eur',
        product_data: {name: 'Puntos ' + product.pts},
        unit_amount: Math.round(product.amount * 100)
      },
      quantity: 1
    }],
    mode: 'payment',
    success_url: 'https://yourdomain.com/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: 'https://yourdomain.com/cancel',
    metadata: {user: user, productId: productId}
  });
  res.json({id: session.id});
});

// Webhook para recibir eventos de Stripe
app.post('/webhook', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.log('Webhook error', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  if(event.type === 'checkout.session.completed'){
    const session = event.data.object;
    // Aquí debes añadir los puntos al usuario en tu base de datos usando session.metadata.user y session.metadata.productId
    console.log('Pago completado, metadata:', session.metadata);
  }
  res.json({received: true});
});

const PORT = process.env.PORT || 4242;
app.listen(PORT, ()=> console.log('Server running on port', PORT));
