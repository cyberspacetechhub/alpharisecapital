import { Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { AuthRequest } from "../middlewares/auth.middleware";
import * as userService from "../services/user.service";

// ─── Trader / Self ────────────────────────────────────────────────────────────

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await userService.getMyProfile(req.userId!);
  res.json({ success: true, data: user });
});

export const getDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = await userService.getMyDashboard(req.userId!);
  res.json({ success: true, data });
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const profile = await userService.updateMyProfile(req.userId!, req.body);
  res.json({ success: true, data: profile });
});

const getFileBuffer = (req: AuthRequest): Buffer | undefined => {
  const reqAny = req as any;
  if (reqAny.file?.buffer) return reqAny.file.buffer;
  if (reqAny.files) {
    if (Array.isArray(reqAny.files) && reqAny.files.length > 0) return reqAny.files[0].buffer;
    const values = Object.values(reqAny.files) as any[][];
    if (values.length > 0 && Array.isArray(values[0]) && values[0].length > 0) {
      return values[0][0]?.buffer;
    }
  }
  return undefined;
};

export const updateAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  const buffer = getFileBuffer(req);
  if (!buffer) { res.status(400).json({ success: false, message: "No file uploaded" }); return; }
  const result = await userService.updateAvatar(req.userId!, buffer);
  res.json({ success: true, data: result });
});

export const uploadFile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const buffer = getFileBuffer(req);
  if (!buffer) { res.status(400).json({ success: false, message: "No file uploaded" }); return; }
  const url = await userService.uploadGeneralFile(buffer);
  res.json({ success: true, url });
});

export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  await userService.changePassword(req.userId!, req.body.currentPassword, req.body.newPassword);
  res.json({ success: true, message: "Password changed successfully" });
});

export const submitKyc = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.submitKyc(req.userId!, req.body);
  res.json({ success: true, data: result });
});

export const cashoutReferralBonus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { cashoutReferralBonus: cashout } = await import("../services/transaction.service");
  const result = await cashout(req.userId!);
  res.json({ success: true, data: result });
});

export const getMyReferrals = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = await userService.getMyReferrals(req.userId!);
  res.json({ success: true, data });
});

// ─── Executor: Trader Management ─────────────────────────────────────────────

export const getAllTraders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { page = "1", limit = "20", search, kycStatus } = req.query as Record<string, string>;
  const result = await userService.getAllTraders(+page, +limit, search, kycStatus);
  res.json({ success: true, ...result });
});

export const getTraderDetails = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = await userService.getTraderDetails(req.params.id);
  res.json({ success: true, data });
});

export const updateKycStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.updateKycStatus(req.params.id, req.body.status);
  res.json({ success: true, data: result });
});

export const toggleUserActive = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.toggleUserActive(req.params.id);
  res.json({ success: true, data: result });
});

export const getExecutorStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const stats = await userService.getExecutorDashboardStats();
  res.json({ success: true, data: stats });
});

export const impersonateTrader = asyncHandler(async (req: AuthRequest, res: Response) => {
  const ip = req.ip ?? "unknown";
  const userAgent = req.headers["user-agent"] ?? "unknown";
  const result = await userService.impersonateTrader(req.params.id, req.userId!, ip, userAgent);
  
  res.cookie("refreshToken", result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ success: true, accessToken: result.accessToken, user: result.user });
});

export const unverifyTrader = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.unverifyTrader(req.params.id);
  res.json({ success: true, data: result });
});

export const manageTraderBalance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.manageTraderBalance(req.params.id, req.userId!, req.body);
  res.json({ success: true, data: result });
});

export const toggleReinvestment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.toggleTraderReinvestment(req.params.id, req.body.canReinvest);
  res.json({ success: true, data: result });
});

export const updateTraderDetails = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await userService.updateTraderDetails(req.params.id, req.body);
  res.json({ success: true, data: result });
});

export const deleteTrader = asyncHandler(async (req: AuthRequest, res: Response) => {
  await userService.deleteTrader(req.params.id);
  res.json({ success: true, message: "Trader account deleted" });
});
