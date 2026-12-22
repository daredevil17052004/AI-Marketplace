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
            className={cn(
              "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[14px] shadow-[0px_4px_32px_rgba(0,0,0,0.08)] text-[13px] font-semibold border bg-[#ffffff]",
              t.type === "success"
                ? "text-[#0d0c22] border-[#a7f3d0]"
                : "text-[#0d0c22] border-[#f9ccdd]"
            )}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#059669]" />
            ) : (
              <XCircle className="w-4 h-4 flex-shrink-0 text-[#ea4c89]" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="ml-1 text-[#6e6d7a] hover:text-[#0d0c22] transition-colors cursor-pointer"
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
        theme: { color: "#0d0c22" },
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

      <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e7e7e9]">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ea4c89]">
                Billing &amp; Token Ledger
              </span>
              <h1 className="text-[28px] sm:text-[32px] font-bold leading-tight text-[#0d0c22]">
                Credits &amp; Usage
              </h1>
              <p className="text-[14px] text-[#6e6d7a]">
                Every agent run deducts credits upfront. Prices in INR — secured by Razorpay.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#3a3546] bg-[#faf9fb] border border-[#e7e7e9] px-4 py-2 rounded-full self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-[#ea4c89]" />
              <span>Append-Only Ledger Guarantee</span>
            </div>
          </div>

          {/* Balance Hero Story Card */}
          <div className="story-card border border-[#e7e7e9] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[#ea4c89] text-[11px] font-bold uppercase tracking-[1.2px]">
                <Zap className="w-4 h-4 fill-[#ea4c89]" />
                <span>Available Credit Balance</span>
              </div>
              <div className="font-expanded text-[48px] sm:text-[60px] font-semibold leading-none text-[#0d0c22] flex items-baseline gap-3">
                <NumberTicker value={balance} />
                <span className="text-[18px] sm:text-[22px] font-bold text-[#6e6d7a]">
                  Credits
                </span>
              </div>
              <p className="text-[14px] text-[#524b63] max-w-md pt-1">
                Credits never expire. Seamlessly run refactoring, summarization, SQL synthesis, and
                SEO agents anytime.
              </p>
            </div>

            <a href="#packages" className="btn-primary self-start md:self-auto">
              <span>Get Credits</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Pricing Tiers */}
          <div id="packages" className="space-y-6">
            <div>
              <h2 className="text-[22px] font-bold text-[#0d0c22]">Top-up Packages</h2>
              <p className="text-[14px] text-[#6e6d7a]">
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
                      "story-card p-7 sm:p-8 flex flex-col justify-between space-y-6 relative transition-all",
                      tier.popular
                        ? "border-2 border-[#0d0c22]"
                        : "border border-[#e7e7e9] hover:border-[#dbdade]"
                    )}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#ea4c89] text-white text-[10px] font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full">
                        Most Popular
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3 className="text-[18px] font-bold text-[#0d0c22]">{tier.title}</h3>
                        <p className="text-[13px] text-[#6e6d7a] mt-1">{tier.description}</p>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="font-expanded text-[36px] font-semibold text-[#0d0c22]">
                          {tier.priceLabel}
                        </span>
                        <span className="text-[13px] font-semibold text-[#6e6d7a]">
                          / {tier.credits} credits
                        </span>
                      </div>

                      <div className="pt-3 border-t border-[#e7e7e9] text-[12px] font-semibold text-[#ea4c89]">
                        {tier.perCredit} &nbsp;·&nbsp;{" "}
                        <span className="text-[#6e6d7a] font-normal">{tier.usdLabel}</span>
                      </div>

                      <ul className="space-y-2 pt-1">
                        {tier.features.map((f) => (
                          <li key={f} className="flex items-center gap-2.5 text-[13px] text-[#524b63]">
                            <span className="w-5 h-5 rounded-full bg-[#fdedf3] text-[#ea4c89] inline-flex items-center justify-center shrink-0">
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
              <span className="text-[12px] text-[#6e6d7a] font-medium">Accepted via Razorpay:</span>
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
              <h2 className="text-[20px] font-bold text-[#0d0c22]">Transaction Ledger</h2>
              <p className="text-[14px] text-[#6e6d7a]">
                Verified audit record of all credit grants and deductions.
              </p>
            </div>

            <div className="story-card border border-[#e7e7e9] overflow-hidden">
              {loadingLedger ? (
                <div className="p-8 text-center text-[13px] text-[#6e6d7a]">Loading ledger…</div>
              ) : ledger.length === 0 ? (
                <div className="p-12 text-center text-[13px] text-[#6e6d7a]">
                  No transaction records yet.
                </div>
              ) : (
                <div className="divide-y divide-[#e7e7e9]">
                  {ledger.map((item) => {
                    const isPositive = item.amount > 0;
                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:p-5 flex items-center justify-between hover:bg-[#faf9fb] transition-colors"
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                              isPositive
                                ? "bg-[#ecfdf5] text-[#059669]"
                                : "bg-[#fdedf3] text-[#ea4c89]"
                            )}
                          >
                            {isPositive ? (
                              <TrendingUp className="w-4 h-4" />
                            ) : (
                              <TrendingDown className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[13px] text-[#0d0c22] capitalize">
                              {item.reason?.replace(/_/g, " ") ||
                                (isPositive ? "Top Up" : "Agent Run")}
                            </p>
                            <p className="text-[12px] text-[#6e6d7a]">{formatDate(item.createdAt)}</p>
                          </div>
                        </div>

                        <div
                          className={cn(
                            "font-mono font-bold text-[13px]",
                            isPositive ? "text-[#059669]" : "text-[#0d0c22]"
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
