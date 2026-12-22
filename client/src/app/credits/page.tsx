"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import NumberTicker from "@/components/NumberTicker";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchCreditLedger,
  createCreditOrder,
  verifyCreditPayment,
  CreditLedgerItem,
} from "@/lib/api";
import { formatDate, cn } from "@/lib/utils";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay: new (options: any) => { open(): void };
  }
}

type ToastType = "success" | "error";
interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

function ToastContainer({ toasts, remove }: { toasts: Toast[]; remove: (id: number) => void }) {
  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[12px] shadow-lg text-[14px] font-semibold border border-[#201515] bg-[#fffefb] text-[#201515]"
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#ff4f00]" />
            ) : (
              <XCircle className="w-4 h-4 flex-shrink-0 text-[#ff4f00]" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="ml-1 text-[#605d52] hover:text-[#201515] transition-colors cursor-pointer"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const TIERS = [
  {
    credits: 50,
    priceLabel: "₹420",
    usdLabel: "~$5",
    popular: false,
    title: "Starter",
    description: "Great for testing and light agent runs.",
    perCredit: "₹8.40 / credit",
    features: ["50 credits", "Never expire", "All agents included"],
  },
  {
    credits: 200,
    priceLabel: "₹1,260",
    usdLabel: "~$15",
    popular: true,
    title: "Builder Pro",
    description: "Optimal for production workflows & high frequency tasks.",
    perCredit: "₹6.30 / credit",
    features: ["200 credits", "25% cheaper per credit", "Priority support"],
  },
  {
    credits: 1000,
    priceLabel: "₹5,040",
    usdLabel: "~$60",
    popular: false,
    title: "Scale Studio",
    description: "Bulk automated agent orchestration for teams.",
    perCredit: "₹5.04 / credit",
    features: ["1,000 credits", "40% cheaper per credit", "Team-scale throughput"],
  },
];

export default function CreditsPage() {
  const { balance, refreshBalance, user } = useAuth();
  const [ledger, setLedger] = useState<CreditLedgerItem[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(true);
  const [purchasingTier, setPurchasingTier] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastCounter = useRef(0);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = ++toastCounter.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadLedger = useCallback(async () => {
    try {
      const data = await fetchCreditLedger();
      setLedger(data);
    } catch {
      // silent — balance still shown via AuthContext
    } finally {
      setLoadingLedger(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCreditLedger()
      .then((data) => {
        if (active) setLedger(data);
      })
      .catch(() => {
        // silent — balance still shown via AuthContext
      })
      .finally(() => {
        if (active) setLoadingLedger(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePurchase = async (credits: number) => {
    if (purchasingTier !== null) return;
    setPurchasingTier(credits);

    try {
      const order = await createCreditOrder(credits);

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Novyra AI Marketplace",
        description: `${credits} Credits`,
        order_id: order.orderId,
        prefill: {
          email: user?.email ?? "",
        },
        theme: { color: "#ff4f00" },
        modal: {
          ondismiss: () => {
            setPurchasingTier(null);
          },
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyCreditPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              credits,
            });

            await refreshBalance();
            await loadLedger();
            addToast("success", `${credits} credits added to your account!`);
          } catch {
            addToast("error", "Payment received but credit deposit failed. Contact support.");
          } finally {
            setPurchasingTier(null);
          }
        },
      });

      rzp.open();
    } catch (err: unknown) {
      setPurchasingTier(null);
      const message = err instanceof Error ? err.message : "Failed to initiate payment.";
      addToast("error", message);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <ToastContainer toasts={toasts} remove={removeToast} />

      <div className="bg-[#fffefb] text-[#201515] flex-1">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#c5c0b1]">
            <div className="space-y-1.5">
              <span className="eyebrow-uppercase text-[#ff4f00] block">
                Billing &amp; Token Ledger
              </span>
              <h1 className="font-display text-[32px] sm:text-[40px] font-medium leading-tight text-[#201515]">
                Credits &amp; Usage
              </h1>
              <p className="text-[16px] text-[#605d52]">
                Every agent run deducts credits upfront. Prices in INR — secured by Razorpay.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#201515] bg-[#f8f4f0] border border-[#c5c0b1] px-4 py-2 rounded-full self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-[#ff4f00]" />
              <span>Append-Only Ledger Guarantee</span>
            </div>
          </div>

          {/* Balance Hero Card */}
          <div className="bg-[#f8f4f0] border border-[#201515] rounded-[12px] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[#ff4f00] text-[12px] font-bold uppercase tracking-[1px]">
                <Zap className="w-4 h-4 fill-[#ff4f00]" />
                <span>Available Credit Balance</span>
              </div>
              <div className="font-display text-[48px] sm:text-[60px] font-medium leading-none text-[#201515] flex items-baseline gap-3">
                <NumberTicker value={balance} />
                <span className="text-[18px] sm:text-[22px] font-semibold text-[#605d52]">
                  Credits
                </span>
              </div>
              <p className="text-[16px] text-[#605d52] max-w-md pt-1">
                Credits never expire. Seamlessly run refactoring, summarization, SQL synthesis, and
                SEO agents anytime.
              </p>
            </div>

            <a href="#packages" className="btn-primary self-start md:self-auto">
              <span>Get Credits</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Pricing Tiers (Zapier Default vs Polarity-Flipped Featured #201515) */}
          <div id="packages" className="space-y-6">
            <div>
              <h2 className="text-[24px] font-semibold text-[#201515]">Top-up Packages</h2>
              <p className="text-[15px] text-[#605d52]">
                Instant replenishment via Razorpay — UPI, cards, net banking &amp; more.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {TIERS.map((tier) => {
                const isLoading = purchasingTier === tier.credits;
                const isDisabled = purchasingTier !== null;

                return (
                  <div
                    key={tier.credits}
                    className={cn(
                      "rounded-[12px] p-7 sm:p-8 flex flex-col justify-between space-y-6 relative transition-all",
                      tier.popular
                        ? "bg-[#201515] text-[#fffefb] border border-[#201515]"
                        : "bg-[#f8f4f0] text-[#201515] border border-[#201515]"
                    )}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 left-6 bg-[#ff4f00] text-[#fffefb] text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                        Most Popular
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3
                          className={cn(
                            "text-[20px] font-bold",
                            tier.popular ? "text-[#fffefb]" : "text-[#201515]"
                          )}
                        >
                          {tier.title}
                        </h3>
                        <p
                          className={cn(
                            "text-[14px] mt-1",
                            tier.popular ? "text-[#c5c0b1]" : "text-[#605d52]"
                          )}
                        >
                          {tier.description}
                        </p>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "font-display text-[40px] font-medium",
                            tier.popular ? "text-[#fffefb]" : "text-[#201515]"
                          )}
                        >
                          {tier.priceLabel}
                        </span>
                        <span
                          className={cn(
                            "text-[14px] font-semibold",
                            tier.popular ? "text-[#c5c0b1]" : "text-[#605d52]"
                          )}
                        >
                          / {tier.credits} credits
                        </span>
                      </div>

                      <div
                        className={cn(
                          "pt-3 border-t text-[13px] font-semibold text-[#ff4f00]",
                          tier.popular ? "border-[#36342e]" : "border-[#c5c0b1]"
                        )}
                      >
                        {tier.perCredit} &nbsp;·&nbsp;{" "}
                        <span
                          className={cn(
                            "font-normal",
                            tier.popular ? "text-[#c5c0b1]" : "text-[#605d52]"
                          )}
                        >
                          {tier.usdLabel}
                        </span>
                      </div>

                      <ul className="space-y-2.5 pt-1">
                        {tier.features.map((f) => (
                          <li
                            key={f}
                            className={cn(
                              "flex items-center gap-2.5 text-[14px]",
                              tier.popular ? "text-[#f8f4f0]" : "text-[#36342e]"
                            )}
                          >
                            <span className="w-5 h-5 rounded-full bg-[#ff4f00]/15 text-[#ff4f00] inline-flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </span>
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePurchase(tier.credits)}
                      disabled={isDisabled}
                      className={cn(
                        "w-full",
                        tier.popular ? "btn-primary" : "btn-secondary",
                        isDisabled && "opacity-60 cursor-not-allowed"
                      )}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Opening Razorpay…</span>
                        </>
                      ) : (
                        <span>Pay {tier.priceLabel}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[13px] text-[#605d52] font-medium">Accepted via Razorpay:</span>
              {["UPI", "Credit Card", "Debit Card", "Net Banking", "Wallets"].map((m) => (
                <span key={m} className="chip-keyword">
                  {m}
                </span>
              ))}
            </div>
          </div>

          {/* Transaction Ledger */}
          <div className="space-y-4">
            <div>
              <h2 className="text-[22px] font-bold text-[#201515]">Transaction Ledger</h2>
              <p className="text-[15px] text-[#605d52]">
                Verified audit record of all credit grants and deductions.
              </p>
            </div>

            <div className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] overflow-hidden">
              {loadingLedger ? (
                <div className="p-8 text-center text-[14px] text-[#605d52]">Loading ledger…</div>
              ) : ledger.length === 0 ? (
                <div className="p-12 text-center text-[14px] text-[#605d52]">
                  No transaction records yet.
                </div>
              ) : (
                <div className="divide-y divide-[#c5c0b1]">
                  {ledger.map((item) => {
                    const isPositive = item.amount > 0;
                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:p-5 flex items-center justify-between hover:bg-[#f8f4f0] transition-colors"
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                              isPositive
                                ? "bg-[#201515] text-[#fffefb]"
                                : "bg-[#f8f4f0] border border-[#c5c0b1] text-[#ff4f00]"
                            )}
                          >
                            {isPositive ? (
                              <TrendingUp className="w-4 h-4" />
                            ) : (
                              <TrendingDown className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[14px] text-[#201515] capitalize">
                              {item.reason?.replace(/_/g, " ") ||
                                (isPositive ? "Top Up" : "Agent Run")}
                            </p>
                            <p className="text-[12px] text-[#605d52]">{formatDate(item.createdAt)}</p>
                          </div>
                        </div>

                        <div
                          className={cn(
                            "font-mono font-bold text-[14px]",
                            isPositive ? "text-[#ff4f00]" : "text-[#201515]"
                          )}
                        >
                          {isPositive ? `+${item.amount}` : item.amount} credits
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
