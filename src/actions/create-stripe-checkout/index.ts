"use server";

import { headers } from "next/headers";
import Stripe from "stripe";

import { auth } from "@/lib/auth";
import { actionClient } from "@/lib/next-safe-actions";

export const createStripeCheckout = actionClient.action(async () => {
  // 1. Verifica a autenticação do usuário
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  // 2. Verifica as variáveis de ambiente
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key not found");
  }

  if (!process.env.STRIPE_ESSENTIAL_PLAN_PRICE_ID) {
    throw new Error("Stripe price ID not found");
  }

  if (!process.env.NEXT_PUBLIC_APP_URL) {
    throw new Error("App URL not found");
  }

  // 3. Inicializa o Stripe
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-12-16.endive",
  });

  // 4. Cria a sessão de Checkout
  const { id: sessionId, url } = await stripe.checkout.sessions.create({
    mode: "subscription",

    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,

    subscription_data: {
      metadata: {
        userId: session.user.id,
      },
    },

    line_items: [
      {
        price: process.env.STRIPE_ESSENTIAL_PLAN_PRICE_ID,
        quantity: 1,
      },
    ],
  });

  // 5. Verifica se o Stripe retornou a URL
  if (!url) {
    throw new Error("Stripe Checkout URL not found");
  }

  // 6. Retorna os dados para o frontend
  return {
    sessionId,
    url,
  };
});
