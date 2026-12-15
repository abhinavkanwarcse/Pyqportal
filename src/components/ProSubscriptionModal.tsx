import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Crown,
  Check,
  BookOpen,
  Gamepad2,
  ShieldCheck,
  Smartphone,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  UpiPaymentTransaction,
  UserAccessStatus,
  UserDoc,
} from '../types.js';
import {
  getMyUpiPaymentStatus,
  getUserAccessStatus,
} from '../services/api.js';
import { PaymentCheckoutSheet } from './PaymentCheckoutSheet.js';

interface ProSubscriptionModalProps {
  isOpen: boolean;
  isProSubscriber: boolean;
  proExpiryDate?: string | null;
  proPlan?: 'monthly' | 'semester' | null;
  currentUser?: UserDoc | null;
  onClose: () => void;
  onSubscribed: (status: UserAccessStatus) => void;
}

export const ProSubscriptionModal: React.FC<ProSubscriptionModalProps> = ({
  isOpen,
  isProSubscriber,
  proExpiryDate,
  proPlan,
  currentUser,
  onClose,
  onSubscribed,
}) => {
  const [plan, setPlan] = useState<'monthly' | 'semester'>(proPlan || 'monthly');
  const [latestTx, setLatestTx] = useState<UpiPaymentTransaction | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fullScreenCheckoutOpen, setFullScreenCheckoutOpen] = useState(false);

  const loadPaymentStatus = async () => {
    const myStatus = await getMyUpiPaymentStatus();
    setLatestTx(myStatus.latestTransaction);
    if (myStatus.isProSubscriber && !isProSubscriber) {
      const updated = await getUserAccessStatus();
      onSubscribed(updated);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      return;
    }
    void loadPaymentStatus();
  }, [isOpen]);

  // Auto-poll pending UTR status every 5s while modal is open so admin approval unlocks Pro automatically
  useEffect(() => {
    if (!isOpen || isProSubscriber || latestTx?.status !== 'pending') return;
    const interval = window.setInterval(() => {
      void loadPaymentStatus();
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isOpen, isProSubscriber, latestTx?.status]);

  if (!isOpen) return null;

  const studentName = currentUser?.name || 'IIIT-NR Student';
  const studentEmail =
    currentUser?.email && currentUser.email.includes('@')
      ? currentUser.email
      : 'student@iiitnr.edu.in';

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    try {
      await loadPaymentStatus();
    } finally {
      setRefreshing(false);
    }
  };

  const formattedExpiry = proExpiryDate
    ? new Date(proExpiryDate).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '30 days';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/75 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full md:max-w-2xl rounded-t-3xl md:rounded-3xl bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl border border-amber-200 dark:border-amber-400/35 shadow-2xl max-h-[88vh] overflow-y-auto text-slate-900 dark:text-[#F8FAFC] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="md:hidden flex justify-center pt-2.5 pb-0.5">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
          </div>

          {/* Sticky Header */}
          <div className="sticky top-0 z-10 bg-gradient-to-r from-amber-500/15 via-white/95 to-indigo-500/10 dark:from-amber-500/20 dark:via-[#090D16]/95 dark:to-indigo-500/15 backdrop-blur-md px-5 py-4 border-b border-amber-200/70 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                <Crown className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-extrabold truncate">
                    AcademiaPYQ Pro Pass
                  </h2>
                  {isProSubscriber && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-lime-400/20 text-emerald-800 dark:text-lime-300 border border-emerald-300 dark:border-lime-400/40 text-[10px] font-extrabold">
                      PRO ACTIVE • Expires {formattedExpiry}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-[#CBD5E1] truncate">
                  Instant activation via UPI Apps, QR, or Card • Solved PYQ Books &amp; E-Books
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pro Modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Tier Comparison Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Free
                  </span>
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-lg font-extrabold">₹0</div>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>All Standard PYQs &amp; Notes</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Offline Vault &amp; Planner</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-indigo-200 dark:border-cyan-400/30 bg-indigo-50/50 dark:bg-cyan-500/10 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-cyan-300">
                    Game Unlocker
                  </span>
                  <Gamepad2 className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
                </div>
                <div className="text-lg font-extrabold">Win 1 Game</div>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0" />
                    <span>Topper Cheat-Sheets &amp; Viva</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400 shrink-0" />
                    <span>+15 Leaderboard Points</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-50/90 to-white dark:from-amber-500/15 dark:to-slate-950 p-4 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Pro Pass
                  </span>
                  <Crown className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-lg font-extrabold">
                  {plan === 'monthly' ? '₹49/mo' : '₹149/sem'}
                </div>
                <ul className="space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Solved PYQ Solution Books</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Curated Reference E-Books</span>
                  </li>
                </ul>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isProSubscriber ? (
              <div className="rounded-2xl border border-emerald-200 dark:border-lime-400/35 bg-emerald-50/70 dark:bg-lime-400/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-lime-300">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>PRO ACTIVE • Expires {formattedExpiry}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Browse Pro Vault
                    </button>
                  </div>
                </div>
                {latestTx && (
                  <p className="text-[11px] font-mono text-emerald-700 dark:text-lime-200">
                    Payment Ref: {latestTx.utrNumber} • ₹{latestTx.amount} ({latestTx.plan})
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-4">
                {/* Plan Switcher */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold">1. Choose Pro Plan</span>
                  <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-950 p-1 border border-slate-300/60 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setPlan('monthly')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        plan === 'monthly'
                          ? 'bg-white dark:bg-amber-400 text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      ₹49 / Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlan('semester')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        plan === 'semester'
                          ? 'bg-white dark:bg-amber-400 text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      ₹149 / Semester
                    </button>
                  </div>
                </div>

                {/* Pending Admin Verification Status or Open Direct UPI Checkout Button */}
                {latestTx && latestTx.status === 'pending' ? (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/35 p-3.5 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
                      <Clock className="w-4 h-4 shrink-0" />
                      <div>
                        <p className="font-bold">Pending Admin Verification</p>
                        <p className="text-[11px] font-mono">
                          UTR / Txn ID: {latestTx.utrNumber} • ₹{latestTx.amount}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshStatus}
                      disabled={refreshing}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-400/40 text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                      <span>Check Status</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFullScreenCheckoutOpen(true)}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs sm:text-sm font-extrabold hover:opacity-95 transition cursor-pointer shadow-sm"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>
                      Pay ₹{plan === 'semester' ? 149 : 49} via Direct UPI &amp; UTR
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
      <PaymentCheckoutSheet
        isOpen={fullScreenCheckoutOpen}
        plan={plan}
        itemTitle={plan === 'semester' ? 'AcademiaPYQ Pro Pass (Semester · 180 Days)' : 'AcademiaPYQ Pro Pass (Monthly · 30 Days)'}
        currentUser={currentUser}
        onClose={() => setFullScreenCheckoutOpen(false)}
        onSubmitted={() => void loadPaymentStatus()}
        onApproved={(status) => {
          setFullScreenCheckoutOpen(false);
          onSubscribed(status);
        }}
      />
    </AnimatePresence>
  );
};
