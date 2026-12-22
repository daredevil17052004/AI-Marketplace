import bcrypt from "bcryptjs";
import { eq, and, gt, isNull } from "drizzle-orm";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { db } from "../db/index.js";
import { users, creditsLedger, passwordResetTokens } from "../db/schema.js";
import { ConflictError, UnauthorizedError, NotFoundError, ValidationError, ForbiddenError } from "../lib/errors.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../lib/tokens.js";
import { sendPasswordResetEmail } from "../lib/mailer.js";
import logger from "../lib/logger.js";

const SALT_ROUNDS = 10;

export interface AuthResult {
    accessToken: string;
    refreshToken: string;
    user: {
        id: string;
        email: string;
        role: "user" | "admin";
    };
}

// ─── Helper: mint tokens and return an AuthResult ─────────────────────────────

async function issueTokens(user: { id: string; email: string; role: "user" | "admin" }): Promise<AuthResult> {
    const refreshTokenId = randomUUID();

    await db
        .update(users)
        .set({ currentRefreshTokenId: refreshTokenId })
        .where(eq(users.id, user.id));

    const accessToken = signAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role,
    });

    const refreshToken = signRefreshToken({
        userId: user.id,
        tokenId: refreshTokenId,
    });

    return { accessToken, refreshToken, user };
}

// ─── Email/Password Auth ──────────────────────────────────────────────────────

export async function registerUser(
    email: string,
    password: string
): Promise<AuthResult> {
    const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

    if (existing.length > 0) {
        throw new ConflictError("Email already registered");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const refreshTokenId = randomUUID();

    const [newUser] = await db
        .insert(users)
        .values({
            email: email.toLowerCase(),
            passwordHash,
            currentRefreshTokenId: refreshTokenId,
        })
        .returning({
            id: users.id,
            email: users.email,
            role: users.role,
        });

    // Provide default signup bonus credits
    await db.insert(creditsLedger).values({
        userId: newUser.id,
        amount: 100,
        reason: "signup_bonus",
    });

    const accessToken = signAccessToken({
        userId: newUser.id,
        email: newUser.email,
        role: newUser.role,
    });

    const refreshToken = signRefreshToken({
        userId: newUser.id,
        tokenId: refreshTokenId,
    });

    return { accessToken, refreshToken, user: newUser };
}

export async function loginUser(
    email: string,
    password: string
): Promise<AuthResult> {
    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            passwordHash: users.passwordHash,
            role: users.role,
            isSuspended: users.isSuspended,
            currentRefreshTokenId: users.currentRefreshTokenId,
        })
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

    if (!user) {
        throw new UnauthorizedError("Invalid email or password");
    }

    if (user.isSuspended) {
        throw new ForbiddenError("Account is suspended. Please contact support.");
    }

    const comparePasswords = await bcrypt.compare(password, user.passwordHash);

    if (!comparePasswords) {
        throw new UnauthorizedError("Invalid email or password");
    }

    return issueTokens({ id: user.id, email: user.email, role: user.role });
}

const googleClient = new OAuth2Client();

export async function loginWithGoogle(idToken: string): Promise<AuthResult> {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId || clientId === "your_google_client_id_here") {
        throw new UnauthorizedError(
            "Google authentication is not configured on the server. Please set GOOGLE_CLIENT_ID."
        );
    }

    let ticket;
    try {
        ticket = await googleClient.verifyIdToken({
            idToken,
            audience: clientId,
        });
    } catch (err) {
        throw new UnauthorizedError(
            `Invalid or expired Google token: ${err instanceof Error ? err.message : "Verification failed"}`
        );
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
        throw new UnauthorizedError("Invalid Google token: missing email in token payload");
    }

    const email = payload.email.toLowerCase();

    // Find or create the user
    const [existingUser] = await db
        .select({
            id: users.id,
            email: users.email,
            role: users.role,
            isSuspended: users.isSuspended,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (existingUser) {
        if (existingUser.isSuspended) {
            throw new ForbiddenError("Account is suspended. Please contact support.");
        }
        return issueTokens({
            id: existingUser.id,
            email: existingUser.email,
            role: existingUser.role,
        });
    }

    // New user via Google — mark passwordHash with google_oauth_ prefix so password login/reset
    // stays disabled and profile reports isGoogleUser=true.
    const [newUser] = await db
        .insert(users)
        .values({
            email,
            passwordHash: `google_oauth_${randomUUID()}`,
        })
        .returning({ id: users.id, email: users.email, role: users.role });

    await db.insert(creditsLedger).values({
        userId: newUser.id,
        amount: 100,
        reason: "signup_bonus",
    });

    return issueTokens(newUser);
}

// ─── Token Management ─────────────────────────────────────────────────────────

export async function refreshAccessToken(
    refreshToken: string
): Promise<{ accessToken: string }> {
    const payload = verifyRefreshToken(refreshToken);

    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            role: users.role,
            isSuspended: users.isSuspended,
            currentRefreshTokenId: users.currentRefreshTokenId,
        })
        .from(users)
        .where(eq(users.id, payload.userId))
        .limit(1);

    if (!user) {
        throw new UnauthorizedError("Invalid refresh token");
    }

    if (user.isSuspended) {
        throw new ForbiddenError("Account is suspended. Please contact support.");
    }

    if (user.currentRefreshTokenId !== payload.tokenId) {
        throw new UnauthorizedError("Invalid refresh token");
    }

    const accessToken = signAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role,
    });

    return { accessToken };
}

export async function logoutUser(userId: string): Promise<void> {
    await db
        .update(users)
        .set({ currentRefreshTokenId: null })
        .where(eq(users.id, userId));
}

export interface UserProfile {
    id: string;
    email: string;
    role: "user" | "admin";
    createdAt: Date;
    isGoogleUser: boolean;
}

export async function getUserProfile(userId: string): Promise<UserProfile> {
    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            passwordHash: users.passwordHash,
            role: users.role,
            createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    if (!user) {
        throw new NotFoundError("User not found");
    }

    const isGoogleUser = user.passwordHash.startsWith("google_oauth_");

    return {
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        isGoogleUser,
    };
}

export async function changeUserPassword(
    userId: string,
    currentPass: string,
    newPass: string
): Promise<void> {
    const [user] = await db
        .select({
            id: users.id,
            passwordHash: users.passwordHash,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    if (!user) {
        throw new NotFoundError("User not found");
    }

    if (user.passwordHash.startsWith("google_oauth_")) {
        throw new ValidationError("Google-authenticated accounts do not use a password.");
    }

    const matches = await bcrypt.compare(currentPass, user.passwordHash);
    if (!matches) {
        throw new UnauthorizedError("Incorrect current password.");
    }

    const newHash = await bcrypt.hash(newPass, SALT_ROUNDS);
    await db
        .update(users)
        .set({ passwordHash: newHash })
        .where(eq(users.id, userId));
}

// ─── Password Reset Flow (AUTH-01) ────────────────────────────────────────────

function hashResetToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
}

export async function requestPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.toLowerCase().trim();

    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            passwordHash: users.passwordHash,
            isSuspended: users.isSuspended,
        })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

    // Silently return to prevent email enumeration attacks
    if (!user || user.isSuspended || user.passwordHash.startsWith("google_oauth_")) {
        return;
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate any prior unused reset tokens for this user
    await db
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(
            and(
                eq(passwordResetTokens.userId, user.id),
                isNull(passwordResetTokens.usedAt)
            )
        );

    await db.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash,
        expiresAt,
    });

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

    try {
        await sendPasswordResetEmail(user.email, resetUrl);
    } catch (err) {
        logger.error({ err, userId: user.id }, "Failed to send password reset email");
    }
}

export async function resetPassword(
    rawToken: string,
    newPassword: string
): Promise<void> {
    const tokenHash = hashResetToken(rawToken);
    const now = new Date();

    const [tokenRecord] = await db
        .select({
            id: passwordResetTokens.id,
            userId: passwordResetTokens.userId,
        })
        .from(passwordResetTokens)
        .where(
            and(
                eq(passwordResetTokens.tokenHash, tokenHash),
                isNull(passwordResetTokens.usedAt),
                gt(passwordResetTokens.expiresAt, now)
            )
        )
        .limit(1);

    if (!tokenRecord) {
        throw new ValidationError("Invalid or expired password reset token.");
    }

    const [user] = await db
        .select({
            id: users.id,
            isSuspended: users.isSuspended,
            passwordHash: users.passwordHash,
        })
        .from(users)
        .where(eq(users.id, tokenRecord.userId))
        .limit(1);

    if (!user) {
        throw new ValidationError("Invalid or expired password reset token.");
    }

    if (user.isSuspended) {
        throw new ForbiddenError("Account is suspended. Please contact support.");
    }

    if (user.passwordHash.startsWith("google_oauth_")) {
        throw new ValidationError("Google-authenticated accounts cannot reset password here.");
    }

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await db.transaction(async (tx) => {
        // Atomically claim the token so concurrent requests cannot reuse it
        const [claimed] = await tx
            .update(passwordResetTokens)
            .set({ usedAt: new Date() })
            .where(
                and(
                    eq(passwordResetTokens.id, tokenRecord.id),
                    isNull(passwordResetTokens.usedAt)
                )
            )
            .returning({ id: passwordResetTokens.id });

        if (!claimed) {
            throw new ValidationError("Invalid or expired password reset token.");
        }

        // Update password and revoke active refresh token
        await tx
            .update(users)
            .set({
                passwordHash: newHash,
                currentRefreshTokenId: null,
            })
            .where(eq(users.id, user.id));
    });
}