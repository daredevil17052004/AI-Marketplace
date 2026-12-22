import { Router } from "express";
import { z } from "zod";
import {
    registerUser,
    loginUser,
    refreshAccessToken,
    logoutUser,
    loginWithGoogle,
    getUserProfile,
    changeUserPassword,
    requestPasswordReset,
    resetPassword,
} from "../services/authService.js";
import { requireAuth } from "../middleware/auth.js";
import { rateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

const refreshSchema = z.object({
    refreshToken: z.string().min(1),
});

const googleSchema = z.object({
    idToken: z.string().min(1),
});

router.post("/register", async (req, res, next) => {
    try {
        const body = registerSchema.parse(req.body);
        const result = await registerUser(body.email, body.password);
        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
});

router.post("/login", async (req, res, next) => {
    try {
        const body = loginSchema.parse(req.body);
        const result = await loginUser(body.email, body.password);
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
});

router.post("/google", async (req, res, next) => {
    try {
        const body = googleSchema.parse(req.body);
        const result = await loginWithGoogle(body.idToken);
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
});

router.post("/refresh", async (req, res, next) => {
    try {
        const body = refreshSchema.parse(req.body);
        const result = await refreshAccessToken(body.refreshToken);
        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
});

router.post("/logout", requireAuth, async (req, res, next) => {
    try {
        await logoutUser(req.user!.userId);
        res.status(204).end();
    } catch (err) {
        next(err);
    }
});

router.get("/me", requireAuth, async (req, res, next) => {
    try {
        const profile = await getUserProfile(req.user!.userId);
        res.json(profile);
    } catch (err) {
        next(err);
    }
});

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

router.post("/change-password", requireAuth, async (req, res, next) => {
    try {
        const body = changePasswordSchema.parse(req.body);
        await changeUserPassword(req.user!.userId, body.currentPassword, body.newPassword);
        res.json({ success: true, message: "Password updated successfully" });
    } catch (err) {
        next(err);
    }
});

const forgotPasswordSchema = z.object({
    email: z.string().email("Please enter a valid email address"),
});

router.post(
    "/forgot-password",
    rateLimiter("forgot_password", 10, 900, { keyBy: "ip" }),
    async (req, res, next) => {
        try {
            const body = forgotPasswordSchema.parse(req.body);
            await requestPasswordReset(body.email);
            res.json({
                success: true,
                message: "If an account with that email exists, a password reset link has been sent.",
            });
        } catch (err) {
            next(err);
        }
    }
);

const resetPasswordSchema = z.object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

router.post(
    "/reset-password",
    rateLimiter("reset_password", 10, 900, { keyBy: "ip" }),
    async (req, res, next) => {
        try {
            const body = resetPasswordSchema.parse(req.body);
            await resetPassword(body.token, body.newPassword);
            res.json({
                success: true,
                message: "Password has been reset successfully. You can now log in.",
            });
        } catch (err) {
            next(err);
        }
    }
);

export default router;