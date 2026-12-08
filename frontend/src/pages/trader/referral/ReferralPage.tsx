import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../../../api/user.api";
import { formatCurrency, formatDate } from "../../../utils";

interface Referral {
  _id: string;
  username: string;
  fullName?: string;
  email: string;
  createdAt: string;
  totalDeposited: number;
  isVerified: boolean;
  bonusEarned: number;
  hasDeposited: boolean;
}

export default function ReferralPage() {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [cashoutError, setCashoutError] = useState("");
  const [cashoutSuccess, setCashoutSuccess] = useState("");

  const { data: dash } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => userApi.getDashboard().then((r) => r.data.data),
  });

  const { data: referrals = [], isLoading } = useQuery<Referral[]>({
    queryKey: ["my-referrals"],
    queryFn: () => userApi.getMyReferrals().then((r) => r.data.data),
  });

  const cashoutMutation = useMutation({
    mutationFn: () => userApi.cashoutReferralBonus(),
    onSuccess: () => {
      setCashoutSuccess("Referral bonus successfully transferred to your available balance!");
      setCashoutError("");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["my-referrals"] });
    },
    onError: (err: any) => {
      setCashoutError(err?.response?.data?.message || "Cashout failed. Try again.");
      setCashoutSuccess("");
    },
  });

  const bonus = (dash as any)?.referralBonus ?? 0;
  const totalReferrals = (dash as any)?.totalReferrals ?? referrals.length;
  const referralCode = (dash as any)?.referralCode ?? (dash as any)?.username ?? "";
  const referralLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/register?ref=${referralCode}`
      : `https://alphariseglobal.vercel.app/register?ref=${referralCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canCashout = bonus >= 20;

  return (
    <div className="space-y-5 max-w-3xl mx-auto pb-10">

      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-white">Referral Program</h1>
        <p className="text-xs text-gray-400 mt-0.5">Earn 3% on every first deposit from traders you refer.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Referrals", value: totalReferrals, mono: true, color: "text-white" },
          { label: "Bonus Earned", value: formatCurrency(bonus), mono: true, color: "text-[#00e676]" },
          { label: "Min. Cashout", value: "$20.00", mono: true, color: "text-amber-400" },
        ].map((s) => (
          <div key={s.label} className="bg-[#121418] border border-gray-800/80 rounded-2xl p-4 text-center">
            <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">{s.label}</p>
            <p className={`text-lg font-black font-mono mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Referral link */}
      <div className="bg-[#121418] border border-gray-800/80 rounded-2xl p-5 space-y-3">
        <p className="text-xs font-bold text-gray-300 uppercase tracking-wider">Your Referral Link</p>
        <div className="flex items-center gap-2 bg-[#0e1520] border border-white/10 rounded-xl p-2.5">
          <span className="flex-1 min-w-0 font-mono text-xs text-gray-300 truncate">{referralLink}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 bg-[#00c076] hover:bg-[#00e676] text-black px-4 py-1.5 rounded-lg text-xs font-black transition-all"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <p className="text-[11px] text-gray-500">Share this link. You earn 3% of their first deposit automatically.</p>
      </div>

      {/* Cashout */}
      <div className="bg-[#121418] border border-gray-800/80 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">Referral Bonus Balance</p>
            <p className="text-2xl font-black text-[#00e676] font-mono mt-0.5">{formatCurrency(bonus)}</p>
          </div>
          <button
            onClick={() => { setCashoutError(""); setCashoutSuccess(""); cashoutMutation.mutate(); }}
            disabled={!canCashout || cashoutMutation.isPending}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
              canCashout
                ? "bg-[#00c076] hover:bg-[#00e676] text-black shadow-md"
                : "bg-white/10 text-gray-500 cursor-not-allowed"
            }`}
          >
            {cashoutMutation.isPending ? "Processing..." : "Cash Out"}
          </button>
        </div>
        {!canCashout && (
          <p className="text-[11px] text-amber-400">
            You need at least $20.00 to cash out. {bonus > 0 ? `$${(20 - bonus).toFixed(2)} more needed.` : ""}
          </p>
        )}
        {cashoutError && <p className="text-xs text-rose-400">{cashoutError}</p>}
        {cashoutSuccess && <p className="text-xs text-emerald-400">{cashoutSuccess}</p>}
      </div>

      {/* Referrals list */}
      <div className="bg-[#121418] border border-gray-800/80 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800/80">
          <p className="text-sm font-bold text-white">Your Referrals</p>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : referrals.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-gray-400">No referrals yet.</p>
            <p className="text-xs text-gray-500 mt-1">Share your link to start earning.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-800/60">
            {referrals.map((r) => (
              <li key={r._id} className="flex items-center justify-between px-5 py-3.5 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0">
                    {r.username[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">@{r.username}</p>
                    <p className="text-[11px] text-gray-400">{formatDate(r.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-right">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Deposited</p>
                    <p className="text-xs font-black text-white font-mono">{formatCurrency(r.totalDeposited)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Bonus</p>
                    <p className={`text-xs font-black font-mono ${r.bonusEarned > 0 ? "text-[#00e676]" : "text-gray-500"}`}>
                      {r.bonusEarned > 0 ? formatCurrency(r.bonusEarned) : "Pending"}
                    </p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    r.hasDeposited
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-amber-500/20 text-amber-400"
                  }`}>
                    {r.hasDeposited ? "Active" : "No deposit"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
