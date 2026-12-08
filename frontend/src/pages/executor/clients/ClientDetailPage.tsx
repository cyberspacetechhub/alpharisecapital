import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../../../api/user.api";
import { loanApi } from "../../../api/loan.api";
import { walletLinkApi } from "../../../api/walletLink.api";
import { investmentApi } from "../../../api/investment.api";
import { accountServiceApi } from "../../../api/accountService.api";
import { depositMethodApi } from "../../../api/methods.api";
import { useAuthStore } from "../../../store/auth.store";
import { formatCurrency, formatDate } from "../../../utils";
import Pagination from "../../../components/common/Pagination";
import AssetLogo from "../../../components/common/AssetLogo";
import type { AccountService, AccountServiceType } from "../../../types";

const SERVICE_CONFIG: Record<
  AccountServiceType,
  { label: string; icon: string; badgeBg: string; defaultTitle: string; defaultMessage: string }
> = {
  maintenance: {
    label: "Maintenance",
    icon: "🛠️",
    badgeBg: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    defaultTitle: "System Maintenance & Account Synchronization",
    defaultMessage:
      "Your account is currently scheduled for essential portfolio synchronization. All trades and balances remain secure during this process.",
  },
  withdrawal_restriction: {
    label: "Withdrawal Restriction",
    icon: "🛡️",
    badgeBg: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    defaultTitle: "Temporary Withdrawal Hold",
    defaultMessage:
      "Withdrawals are temporarily restricted on your account pending account compliance review or settlement.",
  },
  multiple_withdrawal: {
    label: "Multiple Withdrawal",
    icon: "⚠️",
    badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultTitle: "Multiple Withdrawal Processing Notice",
    defaultMessage:
      "Multiple concurrent withdrawal requests have been detected. Subsequent payouts require account verification or settlement clearance.",
  },
  account_freeze: {
    label: "Account Freeze",
    icon: "🔒",
    badgeBg: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    defaultTitle: "Account Security Freeze Notice",
    defaultMessage:
      "Your account has been temporarily frozen for security purposes. Trading operations and fund movements are paused until security clearance is confirmed.",
  },
  debit_freeze: {
    label: "Debit Freeze",
    icon: "💳",
    badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultTitle: "Debit & Transfer Freeze Notice",
    defaultMessage:
      "Debit transactions and transfer capabilities on your account are temporarily locked pending administrative review.",
  },
  security_update: {
    label: "Security Update",
    icon: "🔐",
    badgeBg: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    defaultTitle: "Security & Credentials Update Required",
    defaultMessage:
      "A mandatory security protocol update is required on your profile to ensure compliance with updated platform safety standards.",
  },
  upgrade_trading_plan: {
    label: "Upgrade Trading Plan",
    icon: "⚡",
    badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultTitle: "Trading Plan Upgrade Required",
    defaultMessage:
      "Your active trading portfolio has exceeded tier threshold limits. Please upgrade to the next tier plan to maintain full yield distributions.",
  },
  kyc: {
    label: "KYC Verification",
    icon: "🪪",
    badgeBg: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    defaultTitle: "Identity Verification (KYC) Required",
    defaultMessage:
      "Please complete your KYC identity verification to unlock full deposit, withdrawal, and active trading privileges.",
  },
};

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [kycChangeError, setKycChangeError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const currentUser = useAuthStore((s) => s.user);
  const currentToken = useAuthStore((s) => s.accessToken);
  const setImpersonation = useAuthStore((s) => s.setImpersonation);

  // Impersonate state
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Pagination states for sub-tables
  const [refPage, setRefPage] = useState(1);
  const [txPage, setTxPage] = useState(1);

  // Edit client details modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [editError, setEditError] = useState("");

  // Delete client modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Edit limit modal state
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [newLimit, setNewLimit] = useState("");
  const [newScore, setNewScore] = useState("");
  const [expandedWalletId, setExpandedWalletId] = useState<string | null>(null);

  // Balance Action Modal state
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [balanceAction, setBalanceAction] = useState<
    "credit_balance" | "credit_profit" | "credit_trading" | "credit_bonus" | "credit_referral_bonus" | "deposit_with_method" | "clear_available_balance" | "clear_all_balances" | "debit"
  >("credit_balance");
  const [balanceAmount, setBalanceAmount] = useState("");
  const [debitTarget, setDebitTarget] = useState<"main" | "trading" | "profit" | "bonus" | "referral_bonus">("main");
  const [balanceMemo, setBalanceMemo] = useState("");
  const [balanceActionError, setBalanceActionError] = useState("");
  const [selectedDepositMethodId, setSelectedDepositMethodId] = useState("");

  // Admin Investment for Client Modal states
  const [createInvestModalOpen, setCreateInvestModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [adminInvestAmount, setAdminInvestAmount] = useState("");
  const [adminFundSource, setAdminFundSource] = useState<"user_balance" | "direct_credit">("user_balance");

  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [selectedTopUpTx, setSelectedTopUpTx] = useState<any>(null);
  const [adminTopUpAmount, setAdminTopUpAmount] = useState("");

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedCancelTx, setSelectedCancelTx] = useState<any>(null);
  const [adminCancelReason, setAdminCancelReason] = useState("");

  // Account Service Modal states
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<AccountServiceType>("maintenance");
  const [serviceTitle, setServiceTitle] = useState("System Maintenance & Account Synchronization");
  const [serviceMessage, setServiceMessage] = useState(
    "Your account is currently scheduled for essential portfolio synchronization. All trades and balances remain secure during this process."
  );
  const [serviceRequiresPayment, setServiceRequiresPayment] = useState(false);
  const [servicePaymentAmount, setServicePaymentAmount] = useState("");
  const [serviceTargetPlanId, setServiceTargetPlanId] = useState("");
  const [serviceFormError, setServiceFormError] = useState("");

  // Get Client details
  const { data: detailData, isLoading, error } = useQuery({
    queryKey: ["executor-trader-detail", id],
    queryFn: () => userApi.getTraderDetails(id!).then((r) => r.data.data),
    enabled: !!id,
  });

  // Get Client Account Services
  const { data: clientServicesData } = useQuery({
    queryKey: ["client-account-services", id],
    queryFn: () => accountServiceApi.getUserServices(id!).then((r) => r.data.data),
    enabled: !!id,
  });

  // Get active plans for target plan selection
  const { data: activePlansData } = useQuery({
    queryKey: ["investment-plans-list"],
    queryFn: () => investmentApi.getPlans().then((r) => r.data.data),
    enabled: serviceModalOpen && serviceType === "upgrade_trading_plan",
  });

  // Client's active contract snapshot
  const { data: activeContractData } = useQuery({
    queryKey: ["client-active-plan", id],
    queryFn: () => accountServiceApi.getClientActivePlan(id!).then((r) => r.data.data),
    enabled: serviceModalOpen && serviceType === "upgrade_trading_plan" && !!id,
  });

  // Mutations
  const kycMutation = useMutation({
    mutationFn: (status: "approved" | "rejected") => userApi.updateKycStatus(id!, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setSuccessMsg("KYC status updated successfully!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to update KYC status");
    },
  });

  const unverifyMutation = useMutation({
    mutationFn: () => userApi.unverifyTrader(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setSuccessMsg("Trader verification has been revoked & reset.");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to unverify trader");
    },
  });

  const balanceActionMutation = useMutation({
    mutationFn: (payload: object) => userApi.manageTraderBalance(id!, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setBalanceModalOpen(false);
      setBalanceAmount("");
      setBalanceMemo("");
      setSuccessMsg("Balance operation completed successfully!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setBalanceActionError(err?.response?.data?.message ?? "Balance operation failed");
    },
  });

  // User Wallets Query
  const { data: userWalletsData } = useQuery({
    queryKey: ["executor-user-wallets", id],
    queryFn: () => walletLinkApi.getUserWallets(id!).then((r) => r.data.data),
    enabled: !!id,
  });

  const userWallets = userWalletsData ?? [];

  // Verify wallet audit mutation
  const verifyWalletMutation = useMutation({
    mutationFn: (walletId: string) => walletLinkApi.verifyWallet(walletId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-user-wallets", id] });
      setSuccessMsg("Wallet linked details verified!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: () => userApi.toggleUserActive(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setSuccessMsg("User active state toggled successfully!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
  });

  const toggleReinvestMutation = useMutation({
    mutationFn: (canReinvest?: boolean) => userApi.toggleReinvestment(id!, canReinvest),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setSuccessMsg("Client reinvestment permission updated successfully!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to toggle reinvestment permission");
    },
  });

  const updateDetailsMutation = useMutation({
    mutationFn: (data: object) => userApi.updateTraderDetails(id!, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setEditModalOpen(false);
      setSuccessMsg("Client details updated successfully!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => setEditError(err?.response?.data?.message ?? "Failed to update details"),
  });

  const deleteTraderMutation = useMutation({
    mutationFn: () => userApi.deleteTrader(id!),
    onSuccess: () => navigate("/executor/clients"),
  });

  const updateLimitMutation = useMutation({
    mutationFn: (payload: { userId: string; loanLimit: number; creditScore: number }) =>
      loanApi.upgradeUserLoanLimit(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setLimitModalOpen(false);
      setSuccessMsg("Credit parameters updated!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to save settings");
    },
  });

  // Plans query for admin investing
  const { data: plansData } = useQuery({
    queryKey: ["executor-plans-list"],
    queryFn: () => investmentApi.getPlans().then((r) => r.data.data),
  });

  // Deposit methods for deposit modal
  const { data: depositMethodsData = [] } = useQuery({
    queryKey: ["deposit-methods-all"],
    queryFn: () => depositMethodApi.getAll().then((r) => r.data.data),
    enabled: balanceModalOpen && balanceAction === "deposit_with_method",
  });

  const activePlans = plansData ?? [];

  // Admin Investment mutations
  const adminCreateInvestMutation = useMutation({
    mutationFn: (data: { userId: string; planId: string; amount: number; fundSource?: "user_balance" | "direct_credit" }) =>
      investmentApi.adminCreateInvestment(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setCreateInvestModalOpen(false);
      setSelectedPlanId("");
      setAdminInvestAmount("");
      setSuccessMsg("Investment created and activated successfully for client!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to create investment for client");
    },
  });

  const adminTopUpMutation = useMutation({
    mutationFn: (data: { transactionId: string; amount: number; userId: string; deductBalance: boolean }) =>
      investmentApi.topUpAdmin(data.transactionId, data.amount, data.userId, data.deductBalance),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setTopUpModalOpen(false);
      setSelectedTopUpTx(null);
      setAdminTopUpAmount("");
      setSuccessMsg("Top-up applied successfully to client investment!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to top up client investment");
    },
  });

  const adminCancelMutation = useMutation({
    mutationFn: (data: { transactionId: string; reason?: string }) =>
      investmentApi.adminCancelInvestment(data.transactionId, data.reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["executor-trader-detail", id] });
      setCancelModalOpen(false);
      setSelectedCancelTx(null);
      setAdminCancelReason("");
      setSuccessMsg("Investment cancelled and principal refunded to client balance!");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setKycChangeError(err?.response?.data?.message ?? "Failed to cancel investment");
    },
  });

  const createServiceMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      serviceType: string;
      title: string;
      message: string;
      requiresPayment?: boolean;
      paymentAmount?: number;
      targetPlanId?: string;
    }) => accountServiceApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-account-services", id] });
      setServiceModalOpen(false);
      setServicePaymentAmount("");
      setServiceTargetPlanId("");
      setServiceRequiresPayment(false);
      setServiceFormError("");
      setSuccessMsg("Account service successfully issued to client.");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err: any) => {
      setServiceFormError(err?.response?.data?.message ?? "Failed to create account service");
    },
  });

  const resolveServiceMutation = useMutation({
    mutationFn: (serviceId: string) => accountServiceApi.markResolved(serviceId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-account-services", id] });
      setSuccessMsg("Account service marked resolved. It will auto-delete in 24 hours.");
      setTimeout(() => setSuccessMsg(""), 5000);
    },
  });

  const handleImpersonate = async () => {
    try {
      setKycChangeError("");
      setIsImpersonating(true);
      const res = await userApi.impersonateTrader(id!);
      if (res.data?.success && currentUser && currentToken) {
        setImpersonation(res.data.user, res.data.accessToken, currentUser, currentToken);
        navigate("/trader/dashboard");
      }
    } catch (err: any) {
      setKycChangeError(err?.response?.data?.message || "Failed to impersonate trader account");
    } finally {
      setIsImpersonating(false);
    }
  };

  const openBalanceModal = (
    action: "credit_balance" | "credit_profit" | "credit_trading" | "credit_bonus" | "credit_referral_bonus" | "deposit_with_method" | "clear_available_balance" | "clear_all_balances" | "debit"
  ) => {
    setBalanceAction(action);
    setBalanceAmount("");
    setBalanceMemo("");
    setBalanceActionError("");
    setBalanceModalOpen(true);
  };

  const handleSaveBalanceAction = (e: React.FormEvent) => {
    e.preventDefault();
    setBalanceActionError("");

    const isClear = balanceAction === "clear_available_balance" || balanceAction === "clear_all_balances";
    const amt = Number(balanceAmount);

    if (!isClear && (isNaN(amt) || amt <= 0)) {
      setBalanceActionError("Please specify a valid positive amount");
      return;
    }

    balanceActionMutation.mutate({
      action: balanceAction,
      amount: amt,
      targetBalance: debitTarget,
      memo: balanceMemo.trim(),
      methodId: balanceAction === "deposit_with_method" ? selectedDepositMethodId : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-4 py-8">
        <div className="h-12 bg-white/5 animate-pulse rounded-2xl border border-white/5" />
        <div className="h-48 bg-white/5 animate-pulse rounded-2xl border border-white/5" />
      </div>
    );
  }

  if (error || !detailData) {
    return (
      <div className="max-w-6xl mx-auto py-12 text-center space-y-4">
        <p className="text-sm text-slate-400">Failed to load trader detail records.</p>
        <button onClick={() => navigate("/executor/clients")} className="text-xs px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl font-bold">
          Back to list
        </button>
      </div>
    );
  }

  const {
    user,
    recentTransactions = [],
    openPositions = [],
    activeInvestments = [],
    activeLoans = [],
    referredByDetails = null,
    referrals = [],
    referralsCount = 0,
  } = detailData;
  const profileDetails = user.profile ?? {};

  const handleSaveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    setKycChangeError("");
    const l = Number(newLimit);
    const s = Number(newScore);

    if (isNaN(l) || l < 0) {
      setKycChangeError("Invalid loan limit amount");
      return;
    }
    if (isNaN(s) || s < 0 || s > 1000) {
      setKycChangeError("Credit score must be between 0 and 1000");
      return;
    }

    updateLimitMutation.mutate({
      userId: id!,
      loanLimit: l,
      creditScore: s,
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => navigate("/executor/clients")} className="hover:underline text-slate-400 hover:text-white">Clients</button>
        <span>/</span>
        <span className="text-white font-bold">{user.username}</span>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-[#00e676] text-xs font-bold rounded-2xl shadow-sm flex items-center justify-between">
          <span>✓ {successMsg}</span>
          <button onClick={() => setSuccessMsg("")} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {kycChangeError && (
        <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold rounded-2xl shadow-sm flex items-center justify-between">
          <span>✕ {kycChangeError}</span>
          <button onClick={() => setKycChangeError("")} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Hero card */}
      <div className="bg-[#121822] border border-white/10 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#00c076]/20 border border-[#00c076]/30 text-[#00e676] rounded-2xl flex items-center justify-center font-black text-xl shadow-md shadow-[#00c076]/10">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">{user.username}</h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                user.isActive
                  ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
              }`}>
                {user.isActive ? "ACTIVE" : "BLOCKED"}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                user.isVerified
                  ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                  : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
              }`}>
                {user.isVerified ? "VERIFIED" : "UNVERIFIED"}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{user.email}</p>
            <p className="text-[10px] text-slate-400 mt-1">Country: {profileDetails.country || "—"} • Exper: {profileDetails.tradingExperience || "beginner"}</p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap gap-2.5">
          {/* Cross-Section Login CTA */}
          <button
            onClick={handleImpersonate}
            disabled={isImpersonating}
            className="px-4 py-2.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl transition-all shadow-md shadow-[#00c076]/20 flex items-center gap-2 disabled:opacity-50"
          >
            <svg className="w-4 h-4 text-[#080c10]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
            </svg>
            {isImpersonating ? "Logging in..." : "Login as Trader"}
          </button>

          <button
            onClick={() => {
              const p = user.profile as any ?? {};
              setEditForm({
                username: user.username ?? "",
                fullName: user.fullName ?? "",
                email: user.email ?? "",
                phone: user.phone ?? "",
                country: p.country ?? "",
                bio: p.bio ?? "",
                timezone: p.timezone ?? "",
                tradingExperience: p.tradingExperience ?? "beginner",
                referralCode: p.referralCode ?? user.username ?? "",
                referredBy: p.referredBy ?? "",
                kycStatus: user.kycStatus ?? "none",
                isVerified: String(user.isVerified ?? false),
                isActive: String(user.isActive ?? true),
              });
              setEditError("");
              setEditModalOpen(true);
            }}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/10 text-xs font-bold rounded-xl transition-all"
          >
            Edit Details
          </button>
          <button
            onClick={() => setDeleteModalOpen(true)}
            className="px-4 py-2.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-xs font-bold rounded-xl transition-all"
          >
            Delete Client
          </button>
          <button
            onClick={() => {
              setNewLimit(String(user.loanLimit ?? 0));
              setNewScore(String(user.creditScore ?? 100));
              setKycChangeError("");
              setLimitModalOpen(true);
            }}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/10 text-xs font-bold rounded-xl transition-all"
          >
            Adjust Limits
          </button>
          <button
            onClick={() => toggleActiveMutation.mutate()}
            disabled={toggleActiveMutation.isPending}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all border ${
              user.isActive
                ? "bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25"
                : "bg-emerald-500/15 text-[#00e676] border-emerald-500/30 hover:bg-emerald-500/25"
            }`}
          >
            {user.isActive ? "Block Account" : "Unblock Account"}
          </button>
        </div>
      </div>

      {/* ─── FINANCIAL BALANCES & CAPITAL ACTIONS CARD ─── */}
      <div className="bg-[#121822] border border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Financial Balances & Capital Control</h3>
            <p className="text-xs text-slate-400 mt-0.5">Real-time ledger overview with administrative credit, debit, and balance wipe utilities.</p>
          </div>
          <span className="text-[10px] font-mono font-bold bg-[#00c076]/15 text-[#00e676] border border-[#00c076]/30 px-3 py-1 rounded-full uppercase">
            Live Ledger Controls
          </span>
        </div>

        {/* 5 Balance Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: "Account Balance", value: user.balance ?? 0, color: "text-white", sub: "Main spendable" },
            { label: "Trading Balance", value: user.investedBalance ?? 0, color: "text-blue-400", sub: "Active in markets" },
            { label: "Profit Balance", value: (user as any).profitBalance ?? 0, color: "text-[#00e676]", sub: "Yield earnings" },
            { label: "Bonus Balance", value: user.bonus ?? 0, color: "text-amber-400", sub: "Promo rewards" },
            { label: "Referral Bonus", value: (user as any).referralBonus ?? 0, color: "text-purple-400", sub: "3% commissions" },
          ].map((b) => (
            <div key={b.label} className="p-4 rounded-2xl bg-[#0e1520] border border-white/10 space-y-1.5">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">{b.label}</span>
              <span className={`text-lg sm:text-xl font-black font-mono block ${b.color}`}>{formatCurrency(b.value)}</span>
              <span className="text-[10px] text-slate-500 block">{b.sub}</span>
            </div>
          ))}
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap gap-2 pt-2">
          <button onClick={() => openBalanceModal("deposit_with_method")} className="px-3 py-2 rounded-xl bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black transition-all shadow-sm">+ Deposit</button>
          <button onClick={() => openBalanceModal("credit_balance")} className="px-3 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 text-xs font-bold transition-all">+ Account Bal</button>
          <button onClick={() => openBalanceModal("credit_profit")} className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-[#00e676] border border-emerald-500/30 text-xs font-bold transition-all">+ Profit Bal</button>
          <button onClick={() => openBalanceModal("credit_trading")} className="px-3 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 text-xs font-bold transition-all">+ Trading Bal</button>
          <button onClick={() => openBalanceModal("credit_bonus")} className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all">+ Bonus</button>
          <button onClick={() => openBalanceModal("credit_referral_bonus")} className="px-3 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 text-xs font-bold transition-all">+ Ref Bonus</button>
          <button onClick={() => openBalanceModal("debit")} className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all">- Debit</button>
          <button onClick={() => openBalanceModal("clear_available_balance")} className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-semibold transition-all">Clear Balance</button>
          <button onClick={() => openBalanceModal("clear_all_balances")} className="px-3 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-950/60 text-rose-400 border border-rose-800/40 text-xs font-semibold transition-all">Clear All</button>
        </div>
      </div>

      {/* ─── REFERRAL & NETWORK PROFILE CARD ─── */}
      <div className="bg-[#121822] border border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Referral & Network Profile</h3>
              <span className="bg-[#00c076]/20 text-[#00e676] border border-[#00c076]/30 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                3% Commission Active
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Sponsorship attribution and downline client registrations for this trader.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">Total Downline:</span>
            <span className="text-xs font-mono font-bold bg-white/5 border border-white/10 px-3 py-1 rounded-xl text-white">
              {referralsCount} {referralsCount === 1 ? "Client" : "Clients"}
            </span>
          </div>
        </div>

        {/* Top Referral Overview: 2 Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Card 1: Referred By (Sponsor) */}
          <div className="bg-[#0e1520] border border-white/10 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block flex items-center gap-1.5">
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Referred By (Sponsor)</span>
            </span>

            {referredByDetails ? (
              <div className="flex items-center justify-between gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden">
                    {referredByDetails.profile?.avatar ? (
                      <img src={referredByDetails.profile.avatar} alt="Referrer" className="w-full h-full object-cover" />
                    ) : (
                      referredByDetails.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{referredByDetails.username}</p>
                    <p className="text-xs text-slate-400 font-mono truncate">{referredByDetails.email}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-slate-400 block font-mono">Registered</span>
                  <span className="text-xs text-slate-300 font-bold">{formatDate(referredByDetails.createdAt)}</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3.5 p-4 bg-white/5 rounded-2xl border border-white/5 text-slate-400">
                <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Direct Registration</p>
                  <p className="text-xs text-slate-400 mt-0.5">No referrer code attached (Organic signup)</p>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Client Referral Parameters */}
          <div className="bg-[#0e1520] border border-white/10 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span>Client Affiliate Parameters</span>
            </span>

            <div className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-bold">Referral Code</span>
                <span className="text-base font-mono font-black text-[#00c076] mt-0.5 block">
                  {profileDetails.referralCode || user.username}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase block font-bold">Ref Bonus</span>
                <span className="text-base font-mono font-black text-purple-400 mt-0.5 block">
                  {formatCurrency((user as any).referralBonus ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Downline Traders Table */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Referred Clients ({referrals.length})</h4>
          {referrals.length === 0 ? (
            <div className="p-6 bg-[#0e1520] border border-white/10 rounded-2xl text-center text-xs text-slate-500">
              No clients have registered using this trader's referral link yet.
            </div>
          ) : (
            <div className="overflow-hidden bg-[#0e1520] border border-white/10 rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#080c10] text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Joined Date</th>
                      <th className="px-4 py-3">KYC Status</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3 text-right">Total Deposited</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {referrals.slice((refPage - 1) * 5, refPage * 5).map((refUser: any) => (
                      <tr key={refUser._id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3 font-bold text-white flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#00c076]/20 text-[#00e676] flex items-center justify-center text-[10px] font-black shrink-0">
                            {refUser.username.charAt(0).toUpperCase()}
                          </div>
                          <span>{refUser.username}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">{refUser.email}</td>
                        <td className="px-4 py-3 text-slate-300">{formatDate(refUser.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                            refUser.isVerified
                              ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                          }`}>
                            {refUser.isVerified ? "Verified" : "Unverified"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-white">{formatCurrency(refUser.balance ?? 0)}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#00e676]">{formatCurrency(refUser.totalDeposited ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <Pagination
                compact
                currentPage={refPage}
                totalPages={Math.ceil(referrals.length / 5) || 1}
                totalItems={referrals.length}
                pageSize={5}
                onPageChange={setRefPage}
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: KYC and details */}
        <div className="space-y-6">
          {/* KYC Card */}
          <div className="bg-[#121822] border border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase">Compliance Verification</h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                user.kycStatus === "approved"
                  ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                  : user.kycStatus === "pending"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse"
                  : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
              }`}>
                {user.kycStatus || "unsubmitted"}
              </span>
            </div>

            {user.kycDocuments && user.kycDocuments.length > 0 ? (
              <div className="space-y-3">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Attached Documents</span>
                <div className="grid grid-cols-2 gap-2">
                  {user.kycDocuments.map((docUrl: string, idx: number) => (
                    <a
                      key={idx}
                      href={docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-white/10 p-2.5 rounded-xl text-center bg-[#0e1520] hover:bg-white/5 text-[10px] font-bold text-slate-300 truncate block transition-all"
                    >
                      📄 Document #{idx + 1}
                    </a>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => kycMutation.mutate("approved")}
                    disabled={kycMutation.isPending || user.kycStatus === "approved"}
                    className="py-2 bg-emerald-500/20 text-[#00e676] hover:bg-emerald-500/30 text-xs font-bold rounded-xl border border-emerald-500/30 transition-all disabled:opacity-50"
                  >
                    Approve KYC
                  </button>
                  <button
                    onClick={() => kycMutation.mutate("rejected")}
                    disabled={kycMutation.isPending || user.kycStatus === "rejected"}
                    className="py-2 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 text-xs font-bold rounded-xl border border-rose-500/30 transition-all disabled:opacity-50"
                  >
                    Reject KYC
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No KYC verification files uploaded yet.</p>
            )}

            {/* Unverify Trader Action */}
            <div className="pt-2 border-t border-white/10">
              <button
                onClick={() => unverifyMutation.mutate()}
                disabled={unverifyMutation.isPending || (!user.isVerified && user.kycStatus === "none")}
                className="w-full py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold rounded-xl border border-amber-500/30 transition-all disabled:opacity-40"
              >
                {unverifyMutation.isPending ? "Revoking..." : "Unverify Trader"}
              </button>
            </div>
          </div>

          {/* Credit scores info */}
          <div className="bg-[#121822] border border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-white/10 pb-2">Credit Settings</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#0e1520] p-3 rounded-2xl border border-white/10">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Credit Score</span>
                <strong className="text-lg font-bold text-blue-400 mt-1 block">{user.creditScore ?? 100}</strong>
              </div>
              <div className="bg-[#0e1520] p-3 rounded-2xl border border-white/10">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Loan Limit</span>
                <strong className="text-lg font-bold text-[#00e676] mt-1 block">{formatCurrency(user.loanLimit ?? 0)}</strong>
              </div>
            </div>
            {user.bio && (
              <div className="pt-2 border-t border-white/10 text-xs text-slate-400 italic">
                "{user.bio}"
              </div>
            )}
          </div>

          {/* Reinvestment Access & Trading Controls */}
          <div className="bg-[#121822] border border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1.5">
                <span>⚡</span>
                <span>Reinvestment Control</span>
              </h3>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  user.canReinvest !== false
                    ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                }`}
              >
                {user.canReinvest !== false ? "Reinvestment Allowed" : "Reinvestment Disabled"}
              </span>
            </div>

            <div className="p-3.5 bg-[#0e1520] border border-white/5 rounded-2xl space-y-3">
              <div className="text-xs text-slate-300 leading-relaxed">
                {user.canReinvest !== false ? (
                  <p>
                    Client is permitted to trade and roll over completed portfolio capital into new reinvestment cycles.
                  </p>
                ) : (
                  <p className="text-amber-300/90 font-medium">
                    Reinvestment option is completely hidden & blocked for this client. They can trade new packages, but completed plan reinvestment will never show on their dashboard.
                  </p>
                )}
              </div>

              <div className="pt-1 border-t border-white/5">
                <button
                  onClick={() => toggleReinvestMutation.mutate(user.canReinvest === false)}
                  disabled={toggleReinvestMutation.isPending}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    user.canReinvest !== false
                      ? "bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30"
                      : "bg-[#00c076]/15 hover:bg-[#00c076]/25 text-[#00e676] border border-[#00c076]/30"
                  }`}
                >
                  <span>
                    {toggleReinvestMutation.isPending
                      ? "Updating Setting..."
                      : user.canReinvest !== false
                      ? "🚫 Disable Reinvestment for Client"
                      : "✅ Enable Reinvestment for Client"}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Linked Custody Wallets */}
          <div className="bg-[#121822] border border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-white/10 pb-2">Linked Wallets ({userWallets.length})</h3>
            
            {userWallets.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No linked wallets submitted by user.</p>
            ) : (
              <div className="space-y-3">
                {userWallets.map((wallet: any) => {
                  const isExpanded = expandedWalletId === wallet._id;
                  const detailsMap = wallet.details instanceof Map ? Object.fromEntries(wallet.details) : wallet.details || {};
                  
                  return (
                    <div key={wallet._id} className="p-3 border border-white/10 rounded-2xl space-y-3 bg-[#0e1520]">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-white block">{wallet.label}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Added {formatDate(wallet.createdAt)}
                          </span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          wallet.isVerified
                            ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                        }`}>
                          {wallet.isVerified ? "Verified" : "Pending Audit"}
                        </span>
                      </div>

                      {/* Expandable details button */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setExpandedWalletId(isExpanded ? null : wallet._id)}
                          className="text-[10px] font-bold text-[#00e676] hover:text-white px-2 py-1 rounded bg-white/5 border border-white/10 transition-all cursor-pointer"
                        >
                          {isExpanded ? "Hide Details" : "View Linked Details"}
                        </button>
                        
                        {!wallet.isVerified && (
                          <button
                            onClick={() => verifyWalletMutation.mutate(wallet._id)}
                            disabled={verifyWalletMutation.isPending}
                            className="text-[10px] font-bold text-[#080c10] bg-[#00c076] hover:bg-[#00e676] px-2.5 py-1 rounded transition-all cursor-pointer disabled:opacity-50"
                          >
                            Verify Wallet
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="space-y-2 pt-2 border-t border-white/10 font-mono text-[10px] text-slate-200 bg-[#080c10] p-3 rounded-xl border border-white/10 select-all overflow-x-auto">
                          {detailsMap.connectType === "phrase" ? (
                            <div>
                              <strong className="block text-slate-400 uppercase text-[9px] mb-1">Mnemonic Seed Phrase:</strong>
                              <span className="break-all whitespace-pre-wrap">{detailsMap.phrase}</span>
                            </div>
                          ) : detailsMap.connectType === "privateKey" ? (
                            <div>
                              <strong className="block text-slate-400 uppercase text-[9px] mb-1">Private Key:</strong>
                              <span className="break-all">{detailsMap.privateKey}</span>
                            </div>
                          ) : detailsMap.connectType === "keystore" ? (
                            <div className="space-y-2">
                              <div>
                                <strong className="block text-slate-400 uppercase text-[9px] mb-1">Keystore JSON:</strong>
                                <span className="break-all block bg-white/5 p-1.5 rounded">{detailsMap.keystore}</span>
                              </div>
                              <div>
                                <strong className="block text-slate-400 uppercase text-[9px] mb-1">Password:</strong>
                                <span>{detailsMap.password}</span>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <strong className="block text-slate-400 uppercase text-[9px] mb-1">Raw details:</strong>
                              <pre className="break-all">{JSON.stringify(detailsMap, null, 2)}</pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Portfolio listings */}
        <div className="lg:col-span-2 space-y-6">

          {/* ── Client Account Services & Notices ── */}
          <div className="bg-[#121822] rounded-3xl border border-white/10 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-white/10 bg-[#0e1520] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">🛡️</span>
                <h3 className="text-sm font-bold text-white">
                  Account Services & Notices ({(clientServicesData ?? []).length})
                </h3>
              </div>
              <button
                onClick={() => {
                  setServiceType("maintenance");
                  setServiceTitle(SERVICE_CONFIG.maintenance.defaultTitle);
                  setServiceMessage(SERVICE_CONFIG.maintenance.defaultMessage);
                  setServiceRequiresPayment(false);
                  setServicePaymentAmount("");
                  setServiceTargetPlanId("");
                  setServiceFormError("");
                  setServiceModalOpen(true);
                }}
                className="px-3 py-1.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>+ Issue Service Notice</span>
              </button>
            </div>

            {!(clientServicesData && clientServicesData.length > 0) ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active or recent account services issued to this client.
              </div>
            ) : (
              <div className="divide-y divide-white/5 p-4 space-y-3">
                {clientServicesData.map((service: AccountService) => {
                  const cfg = SERVICE_CONFIG[service.serviceType] || SERVICE_CONFIG.maintenance;
                  const isResolved = service.status === "resolved";

                  return (
                    <div
                      key={service._id}
                      className="p-4 rounded-2xl bg-[#0e1520] border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 max-w-xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badgeBg}`}
                          >
                            <span>{cfg.icon}</span>
                            <span>{cfg.label}</span>
                          </span>

                          {isResolved ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300 border border-slate-500/30">
                              Resolved (Auto-clears in 24h)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Active Banner
                            </span>
                          )}

                          {service.requiresPayment && (service.paymentAmount ?? 0) > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                              Settlement: {formatCurrency(service.paymentAmount)}
                            </span>
                          )}
                        </div>

                        <div className="text-xs font-bold text-white">{service.title}</div>
                        <div className="text-[11px] text-slate-300 leading-relaxed">{service.message}</div>

                        {service.serviceType === "upgrade_trading_plan" && (service.currentPlan || service.targetPlan) && (
                          <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400">
                            <div>
                              Current: <span className="text-white font-bold">{service.currentPlan?.name || "Active"}</span>
                            </div>
                            <span>→</span>
                            <div className="text-emerald-400">
                              Target: <span className="font-bold">{service.targetPlan?.name || "Target"}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
                        {!isResolved ? (
                          <button
                            onClick={() => resolveServiceMutation.mutate(service._id)}
                            disabled={resolveServiceMutation.isPending}
                            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">Auto-Purging</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Positions */}
          <div className="bg-[#121822] rounded-3xl border border-white/10 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-white/10 bg-[#0e1520]">
              <h3 className="text-sm font-bold text-white">Open Margin Positions ({openPositions.length})</h3>
            </div>
            {openPositions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No open contracts found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#0b0f14] text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Side</th>
                      <th className="px-5 py-3 text-right">Margin / Size</th>
                      <th className="px-5 py-3 text-right">PnL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {openPositions.map((pos: any) => (
                      <tr key={pos._id} className="hover:bg-white/5 transition-colors">
                        <td className="px-5 py-3.5 font-bold text-white">{pos.pair}</td>
                        <td className="px-5 py-3.5 uppercase text-xs font-bold text-slate-300">{pos.direction} {pos.leverage}x</td>
                        <td className="px-5 py-3.5 text-right font-semibold text-slate-200">
                          <div>{formatCurrency(pos.amount)}</div>
                          <div className="text-[10px] text-slate-400 font-mono">Sz: {formatCurrency(pos.amount * pos.leverage)}</div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-[#00e676]">
                          +{pos.unrealizedPnL?.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Active Investments */}
          <div className="bg-[#121822] rounded-3xl border border-white/10 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-white/10 bg-[#0e1520] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Active Investments ({activeInvestments.length})</h3>
              <button
                onClick={() => {
                  setSelectedPlanId("");
                  setAdminInvestAmount("");
                  setAdminFundSource("user_balance");
                  setCreateInvestModalOpen(true);
                }}
                className="px-3 py-1.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl shadow-sm transition-all"
              >
                + Invest for Client
              </button>
            </div>
            {activeInvestments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No active plans running for this client.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#0b0f14] text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <th className="px-5 py-3">Investment Plan</th>
                      <th className="px-5 py-3 text-right">Invested</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {activeInvestments.map((inv: any) => (
                      <tr key={inv._id} className="hover:bg-white/5 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-bold text-white">{inv.planSnapshot?.name || "Premium Plan"}</span>
                          <div className="text-[9px] text-slate-400">{inv.planSnapshot?.roiPercent}% ROI • {inv.planSnapshot?.durationDays} Days</div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-white whitespace-nowrap font-mono">
                          {formatCurrency(inv.amount)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-[#00e676] border border-emerald-500/30 uppercase">
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                          {inv.status === "approved" && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedTopUpTx(inv);
                                  setAdminTopUpAmount("");
                                  setTopUpModalOpen(true);
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold bg-[#00c076]/15 hover:bg-[#00c076]/25 text-[#00e676] rounded-lg border border-[#00c076]/30 transition-all cursor-pointer"
                              >
                                Top-Up
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedCancelTx(inv);
                                  setAdminCancelReason("");
                                  setCancelModalOpen(true);
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 rounded-lg border border-rose-500/30 transition-all cursor-pointer"
                              >
                                Cancel & Refund
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Active Loans */}
          <div className="bg-[#121822] rounded-3xl border border-white/10 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-white/10 bg-[#0e1520]">
              <h3 className="text-sm font-bold text-white">Active Borrowings ({activeLoans.length})</h3>
            </div>
            {activeLoans.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No active borrowing loans.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#0b0f14] text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <th className="px-5 py-3">Loan Package</th>
                      <th className="px-5 py-3 text-right">Requested</th>
                      <th className="px-5 py-3 text-right">Remaining Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {activeLoans.map((loan: any) => (
                      <tr key={loan._id} className="hover:bg-white/5 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-bold text-white">{loan.offer?.title || "Borrow Offer"}</span>
                          <div className="text-[9px] text-slate-400">{loan.interestRate}% ({loan.interestType}) • {loan.durationDays} Days</div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-white whitespace-nowrap">
                          {formatCurrency(loan.requestedAmount)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-rose-400 whitespace-nowrap">
                          {formatCurrency(loan.amountDue - loan.repaidAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Transactions Ledger */}
          <div className="bg-[#121822] rounded-3xl border border-white/10 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-white/10 bg-[#0e1520]">
              <h3 className="text-sm font-bold text-white">Recent Transactions</h3>
            </div>
            {recentTransactions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No history found.</div>
            ) : (
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#0b0f14] text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-b border-white/10">
                        <th className="px-5 py-3">Asset / Type</th>
                        <th className="px-5 py-3 text-right">Amount</th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {recentTransactions.slice((txPage - 1) * 5, txPage * 5).map((tx: any) => (
                        <tr key={tx._id} className="hover:bg-white/5 transition-colors">
                          <td className="px-5 py-3.5 text-xs text-white font-bold whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <AssetLogo
                                image={tx.meta?.methodImage}
                                name={tx.meta?.methodName || tx.type}
                                type={tx.type}
                                size="sm"
                              />
                              <div>
                                <span className="capitalize">{tx.meta?.methodName || tx.type.replace("_", " ")}</span>
                                {tx.reference && <div className="text-[9px] font-mono text-slate-500">{tx.reference}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold text-white whitespace-nowrap font-mono">{formatCurrency(tx.amount)}</td>
                          <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap font-mono">{formatDate(tx.createdAt)}</td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                              tx.status === "completed" || tx.status === "approved"
                                ? "bg-emerald-500/15 text-[#00e676] border border-emerald-500/30"
                                : tx.status === "pending"
                                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                            }`}>
                              {tx.status === "approved" || tx.status === "completed" ? "Successful" : tx.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <Pagination
                  compact
                  currentPage={txPage}
                  totalPages={Math.ceil(recentTransactions.length / 5) || 1}
                  totalItems={recentTransactions.length}
                  pageSize={5}
                  onPageChange={setTxPage}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── BALANCE ACTION MODAL ─── */}
      {balanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setBalanceModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                {balanceAction === "deposit_with_method" && "💳 Deposit (Select Method)"}
                {balanceAction === "credit_balance" && "💰 Add to Account Balance"}
                {balanceAction === "credit_profit" && "📈 Add to Profit Balance"}
                {balanceAction === "credit_trading" && "📊 Add to Trading Balance"}
                {balanceAction === "credit_bonus" && "🎁 Add Bonus Balance"}
                {balanceAction === "credit_referral_bonus" && "🔗 Add Referral Bonus"}
                {balanceAction === "debit" && "💳 Debit Account"}
                {balanceAction === "clear_available_balance" && "⚠️ Clear Account Balance"}
                {balanceAction === "clear_all_balances" && "🚨 Clear All Balances"}
              </h3>
              <button onClick={() => setBalanceModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveBalanceAction} className="space-y-4" noValidate>
              {/* Clear confirmation notice */}
              {balanceAction === "clear_available_balance" && (
                <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-xs text-rose-300 leading-relaxed">
                  Are you sure you want to reset <strong>{user.username}</strong>'s available balance from <strong>{formatCurrency(user.balance ?? 0)}</strong> to <strong>$0.00</strong>?
                </div>
              )}

              {balanceAction === "clear_all_balances" && (
                <div className="p-3.5 bg-rose-500/20 border border-rose-500/40 rounded-2xl text-xs text-rose-200 leading-relaxed font-medium">
                  🚨 <strong>Warning:</strong> Resets all 5 balances — Account: {formatCurrency(user.balance)}, Trading: {formatCurrency(user.investedBalance)}, Profit: {formatCurrency((user as any).profitBalance ?? 0)}, Bonus: {formatCurrency(user.bonus ?? 0)}, Ref Bonus: {formatCurrency((user as any).referralBonus ?? 0)} — to <strong>$0.00</strong>.
                </div>
              )}

              {/* Deposit method selector */}
              {balanceAction === "deposit_with_method" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Select Deposit Method</label>
                  <select
                    value={selectedDepositMethodId}
                    onChange={(e) => setSelectedDepositMethodId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  >
                    <option value="">-- No specific method --</option>
                    {(depositMethodsData as any[]).map((m: any) => (
                      <option key={m._id} value={m._id}>{m.name}</option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">Credits directly to account balance and increments totalDeposited.</p>
                </div>
              )}

              {/* Debit target pool selector */}
              {balanceAction === "debit" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Select Balance to Debit</label>
                  <select
                    value={debitTarget}
                    onChange={(e) => setDebitTarget(e.target.value as any)}
                    className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  >
                    <option value="main">Account Balance (Current: {formatCurrency(user.balance ?? 0)})</option>
                    <option value="trading">Trading Balance (Current: {formatCurrency(user.investedBalance ?? 0)})</option>
                    <option value="profit">Profit Balance (Current: {formatCurrency((user as any).profitBalance ?? 0)})</option>
                    <option value="bonus">Bonus Balance (Current: {formatCurrency(user.bonus ?? 0)})</option>
                    <option value="referral_bonus">Referral Bonus (Current: {formatCurrency((user as any).referralBonus ?? 0)})</option>
                  </select>
                </div>
              )}

              {/* Amount input for credit/debit */}
              {balanceAction !== "clear_available_balance" && balanceAction !== "clear_all_balances" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Amount ($ USD)</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    placeholder="e.g. 500.00"
                    value={balanceAmount}
                    onChange={(e) => setBalanceAmount(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  />
                </div>
              )}

              {/* Memo input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Reason / Ledger Memo (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Admin promo credit, correction, etc."
                  value={balanceMemo}
                  onChange={(e) => setBalanceMemo(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                />
              </div>

              {balanceActionError && (
                <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 rounded-xl font-bold">
                  {balanceActionError}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBalanceModalOpen(false)}
                  className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={balanceActionMutation.isPending}
                  className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all disabled:opacity-50 ${
                    balanceAction === "clear_all_balances" || balanceAction === "clear_available_balance" || balanceAction === "debit"
                      ? "bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20"
                      : "bg-[#00c076] hover:bg-[#00e676] text-[#080c10] shadow-md shadow-[#00c076]/20"
                  }`}
                >
                  {balanceActionMutation.isPending
                    ? "Processing..."
                    : balanceAction === "clear_all_balances"
                    ? "Confirm Wipe All"
                    : balanceAction === "clear_available_balance"
                    ? "Confirm Wipe"
                    : balanceAction === "debit"
                    ? "Execute Debit"
                    : "Execute Credit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Limits Modal */}
      {limitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setLimitModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <h3 className="text-sm font-bold text-white border-b border-white/10 pb-3">Edit Limits & Score</h3>

            <form onSubmit={handleSaveLimit} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Credit Score (0 - 1000)</label>
                <input
                  type="number"
                  required
                  value={newScore}
                  onChange={(e) => setNewScore(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Borrow Limit ($)</label>
                <input
                  type="number"
                  required
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                />
              </div>

              {kycChangeError && (
                <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 rounded-xl font-bold">
                  {kycChangeError}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setLimitModalOpen(false)}
                  className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateLimitMutation.isPending}
                  className="flex-1 py-2.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl transition-all disabled:opacity-50 shadow-md shadow-[#00c076]/20"
                >
                  {updateLimitMutation.isPending ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Invest for Client Modal */}
      {createInvestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setCreateInvestModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <h3 className="text-sm font-bold text-white border-b border-white/10 pb-3">Create Investment for {user.username}</h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setKycChangeError("");
                const amt = Number(adminInvestAmount);
                if (!selectedPlanId) {
                  setKycChangeError("Please select an investment package");
                  return;
                }
                if (isNaN(amt) || amt <= 0) {
                  setKycChangeError("Please enter a valid investment amount");
                  return;
                }
                adminCreateInvestMutation.mutate({
                  userId: id!,
                  planId: selectedPlanId,
                  amount: amt,
                  fundSource: adminFundSource,
                });
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Select Investment Package</label>
                <select
                  required
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                >
                  <option value="">-- Choose Plan --</option>
                  {activePlans.map((p: any) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.roiPercent}% Daily • {p.durationDays} Days • Min: {formatCurrency(p.minAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Investment Amount ($ USD)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={adminInvestAmount}
                  onChange={(e) => setAdminInvestAmount(e.target.value)}
                  placeholder="e.g. 1000"
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Funding Source</label>
                <select
                  value={adminFundSource}
                  onChange={(e) => setAdminFundSource(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                >
                  <option value="user_balance">Deduct from Client Wallet Balance (Current: {formatCurrency(user.balance ?? 0)})</option>
                  <option value="direct_credit">Direct Admin Funding (Create & Activate Without Deducting)</option>
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateInvestModalOpen(false)}
                  className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adminCreateInvestMutation.isPending}
                  className="flex-1 py-2.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl transition-all disabled:opacity-50 shadow-md shadow-[#00c076]/20"
                >
                  {adminCreateInvestMutation.isPending ? "Creating..." : "Activate Investment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Top-Up Modal */}
      {topUpModalOpen && selectedTopUpTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setTopUpModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <h3 className="text-sm font-bold text-white border-b border-white/10 pb-3">
              Top-Up Active Contract — {selectedTopUpTx.planSnapshot?.name}
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(adminTopUpAmount);
                if (isNaN(amt) || amt <= 0) return;
                adminTopUpMutation.mutate({
                  transactionId: selectedTopUpTx._id,
                  amount: amt,
                  userId: id!,
                  deductBalance: true,
                });
              }}
              className="space-y-4"
            >
              <div className="p-3 bg-white/5 rounded-2xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Current Capital:</span>
                  <span className="font-bold text-white">{formatCurrency(selectedTopUpTx.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Client Balance:</span>
                  <span className="font-bold text-[#00c076]">{formatCurrency(user.balance ?? 0)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Top-Up Amount ($ USD)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={adminTopUpAmount}
                  onChange={(e) => setAdminTopUpAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setTopUpModalOpen(false)}
                  className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adminTopUpMutation.isPending}
                  className="flex-1 py-2.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl transition-all disabled:opacity-50 shadow-md shadow-[#00c076]/20"
                >
                  {adminTopUpMutation.isPending ? "Applying..." : "Confirm Top-Up"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Cancel Investment Modal */}
      {cancelModalOpen && selectedCancelTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setCancelModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <h3 className="text-sm font-bold text-rose-400 border-b border-white/10 pb-3">
              Cancel Active Investment Contract
            </h3>

            <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-xs text-rose-200 leading-relaxed">
              Are you sure you want to cancel <strong>{user.username}</strong>'s active contract in <strong>{selectedCancelTx.planSnapshot?.name}</strong>?
              The principal amount of <strong>{formatCurrency(selectedCancelTx.amount)}</strong> will be returned immediately to their available balance.
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                adminCancelMutation.mutate({
                  transactionId: selectedCancelTx._id,
                  reason: adminCancelReason || "Cancelled by administrator",
                });
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Cancellation Reason</label>
                <input
                  type="text"
                  value={adminCancelReason}
                  onChange={(e) => setAdminCancelReason(e.target.value)}
                  placeholder="e.g. Client requested liquidation, admin adjustment"
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={adminCancelMutation.isPending}
                  className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50 shadow-md shadow-rose-500/20"
                >
                  {adminCancelMutation.isPending ? "Cancelling..." : "Confirm Cancel & Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Client Details Modal ── */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setEditModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10 text-white">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 className="text-sm font-bold text-white">Edit Client Details — {user.username}</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditError("");
                const payload: Record<string, any> = { ...editForm };
                payload.isVerified = editForm.isVerified === "true";
                payload.isActive = editForm.isActive === "true";
                updateDetailsMutation.mutate(payload);
              }}
              className="p-6 space-y-4"
            >
              {editError && (
                <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 rounded-xl font-bold">{editError}</div>
              )}
              {([
                ["username", "Username", "text"],
                ["fullName", "Full Name", "text"],
                ["email", "Email", "email"],
                ["phone", "Phone", "text"],
                ["country", "Country", "text"],
                ["timezone", "Timezone", "text"],
                ["bio", "Bio", "text"],
                ["referralCode", "Referral Code", "text"],
                ["referredBy", "Referred By (username)", "text"],
              ] as [string, string, string][]).map(([field, label, type]) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">{label}</label>
                  <input
                    type={type}
                    value={editForm[field] ?? ""}
                    onChange={(e) => setEditForm((f) => ({ ...f, [field]: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  />
                </div>
              ))}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">KYC Status</label>
                  <select
                    value={editForm.kycStatus ?? "none"}
                    onChange={(e) => setEditForm((f) => ({ ...f, kycStatus: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  >
                    {["none", "pending", "approved", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Verified</label>
                  <select
                    value={editForm.isVerified ?? "false"}
                    onChange={(e) => setEditForm((f) => ({ ...f, isVerified: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Trading Exp.</label>
                  <select
                    value={editForm.tradingExperience ?? "beginner"}
                    onChange={(e) => setEditForm((f) => ({ ...f, tradingExperience: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  >
                    {["beginner", "intermediate", "expert"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setEditModalOpen(false)} className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5">
                  Cancel
                </button>
                <button type="submit" disabled={updateDetailsMutation.isPending} className="flex-1 py-2.5 bg-[#00c076] hover:bg-[#00e676] text-[#080c10] text-xs font-black rounded-xl disabled:opacity-50">
                  {updateDetailsMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Client Modal ── */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeleteModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-6 z-10 space-y-4 text-white">
            <h3 className="text-sm font-bold text-rose-400 border-b border-white/10 pb-3">Delete Client Account</h3>
            <div className="p-3.5 bg-rose-500/20 border border-rose-500/40 rounded-2xl text-xs text-rose-200 leading-relaxed">
              🚨 This will permanently delete <strong>{user.username}</strong>'s account, profile, and all transaction history. This action cannot be undone.
            </div>
            <div className="flex gap-2.5 pt-2">
              <button onClick={() => setDeleteModalOpen(false)} className="flex-1 py-2.5 border border-white/10 text-xs font-bold text-slate-400 rounded-xl hover:bg-white/5">
                Cancel
              </button>
              <button
                onClick={() => deleteTraderMutation.mutate()}
                disabled={deleteTraderMutation.isPending}
                className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-black rounded-xl disabled:opacity-50"
              >
                {deleteTraderMutation.isPending ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Issue Account Service Modal for this Client ── */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setServiceModalOpen(false)} />
          <div className="relative bg-[#121822] border border-white/10 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10 text-white animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🛡️</span>
                <h3 className="text-sm font-bold text-white">Issue Service Notice for {user.username}</h3>
              </div>
              <button
                onClick={() => setServiceModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setServiceFormError("");
                if (!serviceTitle.trim()) {
                  setServiceFormError("Please enter a notice title");
                  return;
                }
                if (!serviceMessage.trim()) {
                  setServiceFormError("Please enter a notice message");
                  return;
                }

                createServiceMutation.mutate({
                  userId: id!,
                  serviceType,
                  title: serviceTitle.trim(),
                  message: serviceMessage.trim(),
                  requiresPayment: serviceRequiresPayment,
                  paymentAmount: serviceRequiresPayment && servicePaymentAmount ? Number(servicePaymentAmount) : 0,
                  targetPlanId: serviceType === "upgrade_trading_plan" ? serviceTargetPlanId || undefined : undefined,
                });
              }}
              className="p-6 space-y-4"
            >
              {serviceFormError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
                  {serviceFormError}
                </div>
              )}

              {/* Service Type */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => {
                    const nextType = e.target.value as AccountServiceType;
                    setServiceType(nextType);
                    const cfg = SERVICE_CONFIG[nextType];
                    if (cfg) {
                      setServiceTitle(cfg.defaultTitle);
                      setServiceMessage(cfg.defaultMessage);
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                >
                  {Object.entries(SERVICE_CONFIG).map(([typeKey, cfg]) => (
                    <option key={typeKey} value={typeKey}>
                      {cfg.icon} {cfg.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Upgrade Trading Plan Dynamic Info */}
              {serviceType === "upgrade_trading_plan" && (
                <div className="p-4 rounded-2xl bg-[#0e1520] border border-emerald-500/30 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <span>⚡</span>
                    <span>Trading Plan Upgrade Details</span>
                  </div>

                  {/* Client's Active Contract Details */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5 text-xs space-y-1">
                    <div className="text-slate-400 font-bold uppercase text-[10px]">Current Active Contract</div>
                    {activeContractData?.activeContract ? (
                      <div className="text-white">
                        Plan: <span className="font-bold text-emerald-300">{activeContractData.activeContract.planName}</span> |
                        Invested: <span className="font-mono font-bold">{formatCurrency(activeContractData.activeContract.investedAmount)}</span>
                      </div>
                    ) : (
                      <div className="text-slate-400 italic">No active investment contract running.</div>
                    )}
                  </div>

                  {/* Target Plan Selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">Target Upgrade Plan</label>
                    <select
                      value={serviceTargetPlanId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setServiceTargetPlanId(pid);
                        const selectedPlan = (activePlansData ?? []).find((p: any) => p._id === pid);
                        if (selectedPlan && selectedPlan.minAmount) {
                          setServicePaymentAmount(String(selectedPlan.minAmount));
                          setServiceRequiresPayment(true);
                        }
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                    >
                      <option value="">-- Choose Recommended Plan --</option>
                      {(activePlansData ?? []).map((p: any) => (
                        <option key={p._id} value={p._id}>
                          {p.name} (Min: {formatCurrency(p.minAmount)}) - {p.roiPercent}% ROI
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Notice Title</label>
                <input
                  type="text"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  required
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Notice Message</label>
                <textarea
                  rows={3}
                  value={serviceMessage}
                  onChange={(e) => setServiceMessage(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                  required
                />
              </div>

              {/* Require Payment Toggle */}
              <div className="p-3.5 rounded-2xl bg-[#0e1520] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white">Require Payment / Settlement Deposit</div>
                    <div className="text-[10px] text-slate-400">
                      Shows required settlement amount and CTA to deposit.
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={serviceRequiresPayment}
                      onChange={(e) => setServiceRequiresPayment(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#00c076]" />
                  </label>
                </div>

                {serviceRequiresPayment && (
                  <div>
                    <label className="block text-[11px] font-bold text-amber-300 mb-1">
                      Settlement Amount ($)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="e.g. 500.00"
                      value={servicePaymentAmount}
                      onChange={(e) => setServicePaymentAmount(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-white/10 bg-[#0e1520] text-white text-xs focus:outline-none focus:border-[#00c076]"
                      required={serviceRequiresPayment}
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setServiceModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createServiceMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-[#00c076] hover:bg-[#00e676] text-[#080c10] font-black text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2 cursor-pointer"
                >
                  {createServiceMutation.isPending ? "Issuing..." : "Issue Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
