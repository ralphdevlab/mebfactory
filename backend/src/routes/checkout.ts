import { Router } from "express";
import type Stripe from "stripe";
import stripe from "../lib/stripe";
import prisma from "../lib/prisma";
import { sendOrderConfirmation } from "../lib/email";
import { optionalAuth, AuthRequest } from "../middleware/auth";
import { roundMoney, shippingFor } from "../lib/shipping";

const router = Router();

interface CheckoutItemInput {
  productId: string;
  size: string;
  quantity: number;
}

interface ShippingInput {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

const orderInclude = { items: { include: { product: true } } } as const;

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// Starts (or updates) a checkout for guests and logged-in shoppers alike.
// The browser sends the cart lines, email and shipping address; prices are
// always re-read from the database here, never trusted from the client. A
// pending order is saved right away, tied to the PaymentIntent, so the
// Stripe webhook can mark it paid whenever payment lands. Sending back the
// orderId + paymentIntentId from a previous call (e.g. after editing the
// address) updates that same order and intent instead of starting another.
router.post("/create-intent", optionalAuth, async (req: AuthRequest, res) => {
  const userId = req.userId;

  try {
    const email = clean(req.body.email, 254).toLowerCase();
    const rawShipping = (req.body.shipping ?? {}) as Partial<ShippingInput>;
    const shipping: ShippingInput = {
      name: clean(rawShipping.name),
      line1: clean(rawShipping.line1),
      line2: clean(rawShipping.line2),
      city: clean(rawShipping.city, 100),
      state: clean(rawShipping.state, 100),
      postalCode: clean(rawShipping.postalCode, 20),
      country: clean(rawShipping.country, 2).toUpperCase() || "US",
    };
    const rawItems: unknown = req.body.items;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!shipping.name || !shipping.line1 || !shipping.city || !shipping.state || !shipping.postalCode) {
      return res.status(400).json({ error: "Please complete your shipping address." });
    }
    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
      return res.status(400).json({ error: "Your bag is empty." });
    }

    const items: CheckoutItemInput[] = rawItems.map((i: any) => ({
      productId: clean(i?.productId, 64),
      size: clean(i?.size, 20),
      quantity: Number(i?.quantity),
    }));
    if (items.some((i) => !i.productId || !i.size || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 20)) {
      return res.status(400).json({ error: "Your bag has an invalid item." });
    }

    const products = await prisma.product.findMany({
      where: { id: { in: [...new Set(items.map((i) => i.productId))] } },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    for (const item of items) {
      const product = byId.get(item.productId);
      if (!product) {
        return res.status(400).json({ error: "An item in your bag is no longer available." });
      }
      if (!product.inStock) {
        return res.status(400).json({ error: `${product.name} is out of stock.` });
      }
      if (product.sizes.length > 0 && !product.sizes.includes(item.size)) {
        return res.status(400).json({ error: `Size ${item.size} isn't available for ${product.name}.` });
      }
    }

    const lineData = items.map((item) => {
      const product = byId.get(item.productId)!;
      return {
        productId: item.productId,
        size: item.size,
        quantity: item.quantity,
        price: product.salePrice ?? product.price,
      };
    });
    const subtotal = roundMoney(lineData.reduce((sum, l) => sum + l.price * l.quantity, 0));
    const shippingCost = shippingFor(subtotal);
    const total = roundMoney(subtotal + shippingCost);

    const orderFields = {
      userId: userId ?? null,
      email,
      subtotal,
      shippingCost,
      total,
      shippingName: shipping.name,
      shippingLine1: shipping.line1,
      shippingLine2: shipping.line2 || null,
      shippingCity: shipping.city,
      shippingState: shipping.state,
      shippingPostalCode: shipping.postalCode,
      shippingCountry: shipping.country,
    };
    const stripeShipping = {
      name: shipping.name,
      address: {
        line1: shipping.line1,
        line2: shipping.line2 || undefined,
        city: shipping.city,
        state: shipping.state,
        postal_code: shipping.postalCode,
        country: shipping.country,
      },
    };

    // Update an existing pending checkout when the browser hands one back.
    const existingOrderId = clean(req.body.orderId, 64);
    const existingIntentId = clean(req.body.paymentIntentId, 255);
    if (existingOrderId && existingIntentId) {
      const existing = await prisma.order.findUnique({ where: { id: existingOrderId } });
      if (existing && existing.paymentIntentId === existingIntentId && existing.status === "pending") {
        const intent = await stripe.paymentIntents.update(existingIntentId, {
          amount: Math.round(total * 100),
          receipt_email: email,
          shipping: stripeShipping,
          metadata: { orderId: existing.id, userId: userId ?? "" },
        });
        const order = await prisma.$transaction(async (tx) => {
          await tx.orderItem.deleteMany({ where: { orderId: existing.id } });
          return tx.order.update({
            where: { id: existing.id },
            data: { ...orderFields, items: { create: lineData } },
            include: orderInclude,
          });
        });
        return res.json({ clientSecret: intent.client_secret, paymentIntentId: intent.id, order });
      }
    }

    const order = await prisma.order.create({
      data: { ...orderFields, items: { create: lineData } },
      include: orderInclude,
    });
    let intent: Stripe.PaymentIntent;
    try {
      intent = await stripe.paymentIntents.create({
        amount: Math.round(total * 100),
        currency: "usd",
        receipt_email: email,
        shipping: stripeShipping,
        metadata: { orderId: order.id, userId: userId ?? "" },
      });
    } catch (stripeErr) {
      // Don't leave a pending order behind that can never be paid.
      await prisma.order.delete({ where: { id: order.id } });
      throw stripeErr;
    }
    const saved = await prisma.order.update({
      where: { id: order.id },
      data: { paymentIntentId: intent.id },
      include: orderInclude,
    });

    console.log(`[checkout] order ${saved.id} pending, total=${total} userId=${userId ?? "guest"}`);
    res.json({ clientSecret: intent.client_secret, paymentIntentId: intent.id, order: saved });
  } catch (err: any) {
    // Most commonly Stripe rejecting STRIPE_SECRET_KEY; log the real error.
    console.error("[checkout] create-intent failed:", {
      userId,
      message: err.message,
      type: err.type,
      code: err.code,
      statusCode: err.statusCode,
    });
    res.status(500).json({ error: "Could not start checkout. Please try again in a moment." });
  }
});

// Lets the confirmation page load an order after a refresh or after a
// payment method that redirects away (e.g. bank authentication) and back.
// Proving you hold the PaymentIntent's client secret is what authorizes it,
// so guests can see their own order without an account.
router.get("/order", async (req, res) => {
  try {
    const intentId = clean(req.query.payment_intent, 255);
    const secret = clean(req.query.client_secret, 255);
    if (!intentId || !secret) {
      return res.status(400).json({ error: "Missing payment details" });
    }
    const intent = await stripe.paymentIntents.retrieve(intentId);
    if (intent.client_secret !== secret) {
      return res.status(404).json({ error: "Order not found" });
    }
    const order = await prisma.order.findUnique({ where: { paymentIntentId: intentId }, include: orderInclude });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json({ order, paymentStatus: intent.status });
  } catch {
    res.status(404).json({ error: "Order not found" });
  }
});

// Mounted separately from the router above - it needs the raw request body
// (not the JSON-parsed one the rest of the app uses) to verify the Stripe
// signature, and it's public since Stripe, not a logged-in user, calls it.
export const stripeWebhookRouter = Router();

stripeWebhookRouter.post("/stripe", async (req, res) => {
  const signature = req.headers["stripe-signature"];

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature as string,
      process.env.STRIPE_WEBHOOK_SECRET as string,
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${(err as Error).message}`);
  }

  try {
    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;

      const order = await prisma.order.findUnique({ where: { paymentIntentId: paymentIntent.id } });
      if (!order) {
        // The order may not be created yet if this webhook beat the
        // frontend's POST /api/orders call. Returning a non-2xx makes
        // Stripe retry the webhook automatically until it lands.
        return res.status(404).json({ error: "Order not found for payment intent" });
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: { status: "paid" },
        include: { items: { include: { product: true } }, user: true },
      });

      console.log(`[webhook] order ${updated.id} marked paid for userId=${updated.userId ?? "guest"}`);
      if (updated.userId) {
        await prisma.cartItem.deleteMany({ where: { userId: updated.userId } });
      }

      // Best-effort: a broken/misconfigured RESEND_API_KEY throwing here
      // used to happen BEFORE the cart was cleared above, so the cart never
      // got cleared at all when email sending failed. Marking the order
      // paid and clearing the cart are the two things that matter; a failed
      // confirmation email is unfortunate but shouldn't block either of
      // them, so it's now last and its own failure is just logged.
      try {
        const to = updated.email ?? updated.user?.email;
        if (to) await sendOrderConfirmation(to, updated);
      } catch (emailErr) {
        console.error(`[webhook] sendOrderConfirmation failed for order ${updated.id}:`, emailErr);
      }
    }

    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ error: "Webhook handler failed" });
  }
});

export default router;
