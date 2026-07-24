import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import Stripe from 'stripe';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, 'stripe-server', '.env') });

const inscripcionesDir = path.join(__dirname, 'inscripciones');

const stripeSecret = process.env.STRIPE_SECRET_KEY;
const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
const port = Number(process.env.PORT || 4242);

function resolveClientOrigin() {
  if (process.env.CLIENT_ORIGIN) {
    return process.env.CLIENT_ORIGIN.replace(/\/$/, '');
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  }
  if (process.env.VERCEL_URL) {
    return 'https://' + process.env.VERCEL_URL;
  }
  return 'http://localhost:' + port;
}

const clientOrigin = resolveClientOrigin();

if (!stripeSecret || !publishableKey) {
  console.error('Falta STRIPE_SECRET_KEY o STRIPE_PUBLISHABLE_KEY en .env');
  if (!process.env.VERCEL) {
    process.exit(1);
  }
}

const stripe = stripeSecret
  ? new Stripe(stripeSecret, { apiVersion: '2025-03-31.basil' })
  : null;

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());
app.use(express.static(inscripcionesDir));

app.get('/api/config', (_req, res) => {
  if (!publishableKey) {
    res.status(500).json({ error: 'Falta STRIPE_PUBLISHABLE_KEY' });
    return;
  }
  res.json({ publishableKey });
});

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    if (!stripe) {
      res.status(500).json({ error: 'Falta STRIPE_SECRET_KEY' });
      return;
    }

    const {
      referencia = 'CE2380093355465334A60',
      amountMxn,
      matricula = '',
      alumno = '',
      email = '',
    } = req.body || {};

    const amount = Number(amountMxn);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Monto inválido' });
      return;
    }

    const unitAmount = Math.round(amount * 100);
    const base = clientOrigin.replace(/\/$/, '');

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      ui_mode: 'custom',
      currency: 'mxn',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'mxn',
            unit_amount: unitAmount,
            product_data: {
              name: 'Inscripción UACJ',
              description: 'Referencia: ' + referencia,
              metadata: { referencia_pago: referencia },
            },
          },
          quantity: 1,
        },
      ],
      customer_email: email || undefined,
      metadata: {
        referencia_pago: referencia,
        matricula: String(matricula),
        alumno: String(alumno),
      },
      return_url: base + '/pagoExito.html',
    });

    res.json({
      clientSecret: session.client_secret,
      sessionId: session.id,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Error al crear sesión' });
  }
});

app.get('/', (_req, res) => {
  res.redirect('/wfrmCredit.html');
});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log('UACJ + Stripe: http://localhost:' + port + '/wfrmCredit.html');
    console.log('CLIENT_ORIGIN:', clientOrigin);
  });
}

export default app;
