import Razorpay from "razorpay";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { creditsLedger } from "../db/schema.js";
import { ValidationError, AppError } from "../lib/errors.js";
import { getUserBalance } from "./creditService.js";
import { publisher, getUserChannel } from "../lib/pubsub.js";
import { withSpan } from "../lib/telemetry.js";

// --------------------------------------------------------------------------
// Credit tiers — must stay in sync with the frontend TIERS array
// --------------------------------------------------------------------------
export const CREDIT_TIERS: Record<number, { priceInr: number; label: string }> =
{
  50: { priceInr: 420, label: "Starter" },        // ~$5 at 84 INR/USD
  200: { priceInr: 1260, label: "Builder Pro" },   // ~$15
  1000: { priceInr: 5040, label: "Scale Studio" }, // ~$60
};

// --------------------------------------------------------------------------
// Razorpay instance (lazy-initialised so the app can start without keys)
// --------------------------------------------------------------------------
function getRazorpay(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new AppError(
      503,
      "Payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
    );
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// --------------------------------------------------------------------------
// Create a Razorpay order for the selected credit tier
// --------------------------------------------------------------------------
export async function createCreditOrder(userId: string,credits: number): Promise<{
  orderId: string;
  amount: number;
  currency: string;
  credits: number;
  keyId: string;
}> {
  return withSpan("payment.createCreditOrder", { "user.id": userId, "payment.credits": credits }, async (span) => {
    const tier = CREDIT_TIERS[credits];
    if (!tier) {
      throw new ValidationError(
        `Invalid credit package. Allowed: ${Object.keys(CREDIT_TIERS).join(", ")}.`
      );
    }

    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: tier.priceInr * 100, // Razorpay expects paise
      currency: "INR",
      receipt: `credits_${credits}_${Date.now()}`,
      notes: {
        userId,
        credits: String(credits),
        label: tier.label
      },
    });

    span.setAttribute("payment.order_id", order.id);

    return {
      orderId: order.id,
      amount: tier.priceInr * 100,
      currency: "INR",
      credits,
      keyId: process.env.RAZORPAY_KEY_ID!,
    };
  });
}

// --------------------------------------------------------------------------
// Verify Razorpay signature and deposit credits into the user's ledger
// --------------------------------------------------------------------------
export async function verifyAndCreditPayment(
  userId: string,
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  credits: number
): Promise<{ balance: number }> {
  return withSpan(
    "payment.verifyAndCreditPayment",
    {
      "user.id": userId,
      "payment.order_id": razorpayOrderId,
      "payment.id": razorpayPaymentId,
      "payment.credits": credits,
    },
    async () => {
      // 1. Verify HMAC signature
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keySecret) {
        throw new AppError(503, "Payment gateway secret is not configured.");
      }

      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSignature !== razorpaySignature) {
        throw new AppError(400, "Payment verification failed — invalid signature.");
      }

      // 2. Validate tier
      if (!CREDIT_TIERS[credits]) {
        throw new ValidationError("Invalid credit amount in verified payment.");
      }

      // 3. Insert ledger entry
      await db.insert(creditsLedger).values({
        userId,
        amount: credits,
        reason: "topup",
      });

      return getUserBalance(userId);
    }
  );
}


//RazorPay WebHook
export async function handleRazorpayWebhook(
  rawBody: Buffer | string,
  signature: string,
): Promise<{ received: boolean, status: string}> {
  return withSpan("payment.handleRazorpayWebhook", {}, async (span) => {
    const webHookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if(!webHookSecret){
      throw new AppError(503,"Payment Gateway secret key not configured")
    }

    // verification
    const expectedSignature = crypto
      .createHmac("sha256", webHookSecret)
      .update(rawBody)
      .digest("hex");

    if(expectedSignature !== signature){
      throw new AppError(400, "Invalid webhook signature")
    };

    const event = typeof rawBody === "string" ? JSON.parse(rawBody) : JSON.parse(rawBody.toString("utf8"));
    span.setAttribute("payment.event", String(event.event ?? "unknown"));

    // handle payment/order sucess 
    if(event.event === "payment.captured" || event.event === "order.paid"){
      const payment = event.payload.payment.entity;
      const paymentId: string = payment.id;
      const notes = payment.notes || {};
      const userId: string = notes.userId;
      const credits = Number(notes.credits);

      span.setAttribute("payment.id", paymentId);

      if(!userId || !credits){
        span.setAttribute("payment.status", "skipped_missing_metadat");
        return{
          received : true,
          status: "skipped_missing_metadat"
        }
      }

      //idempotency check
      const existingPayment = await db
        .select( { id: creditsLedger.id } )
        .from(creditsLedger)
        .where(eq(creditsLedger.referenceId, paymentId))
        .limit(1);

      if(existingPayment.length>0){
        span.setAttribute("payment.status", "already_credited");
        return{
          received:true,
          status:"already_credited"
        }
      }


      //deposit credits
      await db.insert(creditsLedger).values({
        userId,
        amount: credits,
        reason: "topup",
        referenceId: paymentId,
      })

      //Brodcast this on real-time over web-socket
      const currentBalance = await getUserBalance(userId);
      await publisher.publish(
        getUserChannel(userId),
        JSON.stringify({
          type: "balance_updated",
          balance: currentBalance.balance,
          creditsAdded: credits,
        })
      );

      span.setAttribute("payment.status", "success");
      return {
        received: true,
        status: "success",
      }
    }

    span.setAttribute("payment.status", "ignored_event");
    return{
      received:true,
      status:"ignored_event"
    }
  });
}