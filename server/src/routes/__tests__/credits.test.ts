import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import express, { Request, Response, NextFunction } from "express";
import request from "supertest";
import crypto from "crypto";
import { ZodError } from "zod";
import { AppError } from "../../lib/errors.js";

const mockOrdersCreate = vi.fn();

vi.mock("razorpay", () => ({
  default: class MockRazorpay {
    orders = {
      create: mockOrdersCreate,
    };
  },
}));

vi.mock("../../db/index.js", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("../../lib/pubsub.js", () => ({
  publisher: {
    publish: vi.fn().mockResolvedValue(1),
  },
  getUserChannel: vi.fn((userId: string) => `user:${userId}:jobs`),
}));

vi.mock("../../lib/tokens.js", () => ({
  verifyAccessToken: vi.fn(),
}));

import creditRoutes from "../credits.js";
import { db } from "../../db/index.js";
import { publisher } from "../../lib/pubsub.js";
import { verifyAccessToken } from "../../lib/tokens.js";

function buildTestApp() {
  const app = express();
  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use("/api/credits", creditRoutes);
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: err.issues.map((i) => i.message).join(", ") });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  });
  return app;
}

describe("Payment & Credit Routes (/api/credits)", () => {
  const app = buildTestApp();
  const TEST_KEY_ID = "rzp_test_123";
  const TEST_KEY_SECRET = "test_razorpay_secret";
  const TEST_WEBHOOK_SECRET = "test_webhook_secret";
  const TEST_USER = { userId: "user-123", email: "user@test.com", role: "user" as const };

  beforeAll(() => {
    process.env.RAZORPAY_KEY_ID = TEST_KEY_ID;
    process.env.RAZORPAY_KEY_SECRET = TEST_KEY_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = TEST_WEBHOOK_SECRET;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyAccessToken).mockReturnValue(TEST_USER);
  });

  describe("POST /api/credits/webhook", () => {
    it("returns 400 when x-razorpay-signature header is missing", async () => {
      const res = await request(app)
        .post("/api/credits/webhook")
        .send({ event: "payment.captured" });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/missing x-razorpay-signature/i);
    });

    it("returns 400 when webhook signature is invalid", async () => {
      const res = await request(app)
        .post("/api/credits/webhook")
        .set("x-razorpay-signature", "invalid_sig")
        .send({ event: "payment.captured" });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/invalid webhook signature/i);
    });

    it("credits user and publishes balance update on valid payment.captured webhook", async () => {
      const payload = {
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_valid_001",
              notes: { userId: TEST_USER.userId, credits: "200" },
            },
          },
        },
      };
      const raw = JSON.stringify(payload);
      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(raw)
        .digest("hex");

      const mockSelectIdempotency = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([]),
      };
      const mockSelectBalance = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ balance: 250 }]),
      };
      vi.mocked(db.select)
        .mockReturnValueOnce(mockSelectIdempotency as any)
        .mockReturnValueOnce(mockSelectBalance as any);

      const mockInsert = {
        values: vi.fn().mockResolvedValue(undefined),
      };
      vi.mocked(db.insert).mockReturnValue(mockInsert as any);

      const res = await request(app)
        .post("/api/credits/webhook")
        .set("Content-Type", "application/json")
        .set("x-razorpay-signature", signature)
        .send(raw);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ received: true, status: "success" });
      expect(mockInsert.values).toHaveBeenCalledWith({
        userId: TEST_USER.userId,
        amount: 200,
        reason: "topup",
        referenceId: "pay_valid_001",
      });
      expect(publisher.publish).toHaveBeenCalledWith(
        `user:${TEST_USER.userId}:jobs`,
        JSON.stringify({
          type: "balance_updated",
          balance: 250,
          creditsAdded: 200,
        })
      );
    });

    it("enforces idempotency and avoids double-crediting duplicate webhooks", async () => {
      const payload = {
        event: "order.paid",
        payload: {
          payment: {
            entity: {
              id: "pay_dup_001",
              notes: { userId: TEST_USER.userId, credits: "50" },
            },
          },
        },
      };
      const raw = JSON.stringify(payload);
      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(raw)
        .digest("hex");

      const mockSelectIdempotency = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: "ledger-existing-1" }]),
      };
      vi.mocked(db.select).mockReturnValueOnce(mockSelectIdempotency as any);

      const res = await request(app)
        .post("/api/credits/webhook")
        .set("Content-Type", "application/json")
        .set("x-razorpay-signature", signature)
        .send(raw);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ received: true, status: "already_credited" });
      expect(db.insert).not.toHaveBeenCalled();
      expect(publisher.publish).not.toHaveBeenCalled();
    });

    it("skips crediting when webhook payment metadata is missing", async () => {
      const payload = {
        event: "payment.captured",
        payload: {
          payment: {
            entity: { id: "pay_no_notes", notes: {} },
          },
        },
      };
      const raw = JSON.stringify(payload);
      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(raw)
        .digest("hex");

      const res = await request(app)
        .post("/api/credits/webhook")
        .set("Content-Type", "application/json")
        .set("x-razorpay-signature", signature)
        .send(raw);

      expect(res.status).toBe(200);
      expect(res.body.received).toBe(true);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it("ignores non-payment events gracefully", async () => {
      const raw = JSON.stringify({ event: "payment.authorized" });
      const signature = crypto
        .createHmac("sha256", TEST_WEBHOOK_SECRET)
        .update(raw)
        .digest("hex");

      const res = await request(app)
        .post("/api/credits/webhook")
        .set("Content-Type", "application/json")
        .set("x-razorpay-signature", signature)
        .send(raw);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ received: true, status: "ignored_event" });
    });
  });

  describe("Authentication guard on protected credit endpoints", () => {
    it("returns 401 on GET /balance, GET /ledger, POST /order, POST /verify without token", async () => {
      const [bal, led, ord, ver] = await Promise.all([
        request(app).get("/api/credits/balance"),
        request(app).get("/api/credits/ledger"),
        request(app).post("/api/credits/order").send({ credits: 50 }),
        request(app).post("/api/credits/verify").send({}),
      ]);

      expect(bal.status).toBe(401);
      expect(led.status).toBe(401);
      expect(ord.status).toBe(401);
      expect(ver.status).toBe(401);
    });
  });

  describe("GET /api/credits/balance & GET /api/credits/ledger", () => {
    it("returns balance for authenticated user", async () => {
      const mockSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ balance: 120 }]),
      };
      vi.mocked(db.select).mockReturnValueOnce(mockSelect as any);

      const res = await request(app)
        .get("/api/credits/balance")
        .set("Authorization", "Bearer valid-token");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ balance: 120 });
    });

    it("returns ledger entries for authenticated user", async () => {
      const entries = [{ id: "entry-1", amount: 100, reason: "signup_bonus" }];
      const mockSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockResolvedValue(entries),
      };
      vi.mocked(db.select).mockReturnValueOnce(mockSelect as any);

      const res = await request(app)
        .get("/api/credits/ledger")
        .set("Authorization", "Bearer valid-token");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(entries);
    });
  });

  describe("POST /api/credits/order", () => {
    it("returns 400 on invalid Zod payload", async () => {
      const res = await request(app)
        .post("/api/credits/order")
        .set("Authorization", "Bearer valid-token")
        .send({ credits: -10 });

      expect(res.status).toBe(400);
    });

    it("returns 400 for unsupported credit tier", async () => {
      const res = await request(app)
        .post("/api/credits/order")
        .set("Authorization", "Bearer valid-token")
        .send({ credits: 999 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/invalid credit package/i);
    });

    it("creates a Razorpay order for a valid credit tier", async () => {
      mockOrdersCreate.mockResolvedValueOnce({ id: "order_rzp_123" });

      const res = await request(app)
        .post("/api/credits/order")
        .set("Authorization", "Bearer valid-token")
        .send({ credits: 200 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        orderId: "order_rzp_123",
        amount: 126000,
        currency: "INR",
        credits: 200,
        keyId: TEST_KEY_ID,
      });
      expect(mockOrdersCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 126000,
          currency: "INR",
          notes: expect.objectContaining({
            userId: TEST_USER.userId,
            credits: "200",
          }),
        })
      );
    });
  });

  describe("POST /api/credits/verify", () => {
    it("returns 400 when verification payload fails Zod schema", async () => {
      const res = await request(app)
        .post("/api/credits/verify")
        .set("Authorization", "Bearer valid-token")
        .send({ razorpayOrderId: "order_1" });

      expect(res.status).toBe(400);
    });

    it("returns 400 when Razorpay HMAC signature is invalid", async () => {
      const res = await request(app)
        .post("/api/credits/verify")
        .set("Authorization", "Bearer valid-token")
        .send({
          razorpayOrderId: "order_123",
          razorpayPaymentId: "pay_123",
          razorpaySignature: "tampered_sig",
          credits: 50,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/invalid signature/i);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it("verifies signature, credits ledger, and returns updated balance", async () => {
      const orderId = "order_valid_1";
      const paymentId = "pay_valid_1";
      const signature = crypto
        .createHmac("sha256", TEST_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const mockInsert = {
        values: vi.fn().mockResolvedValue(undefined),
      };
      vi.mocked(db.insert).mockReturnValueOnce(mockInsert as any);

      const mockSelect = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([{ balance: 150 }]),
      };
      vi.mocked(db.select).mockReturnValueOnce(mockSelect as any);

      const res = await request(app)
        .post("/api/credits/verify")
        .set("Authorization", "Bearer valid-token")
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
          credits: 50,
        });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ balance: 150 });
      expect(mockInsert.values).toHaveBeenCalledWith({
        userId: TEST_USER.userId,
        amount: 50,
        reason: "topup",
      });
    });
  });
});
