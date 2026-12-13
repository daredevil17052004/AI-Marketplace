import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConflictError, UnauthorizedError, ValidationError } from "../../lib/errors.js";

vi.mock("../../db/index.js", () => ({
    db: {
        select: vi.fn(),
        insert: vi.fn(),
        update: vi.fn(),
        transaction: vi.fn(),
    },
}));

vi.mock("bcryptjs", () => ({
    default: {
        hash: vi.fn(),
        compare: vi.fn(),
    },
}));

vi.mock("../../lib/tokens.js", () => ({
    signAccessToken: vi.fn().mockReturnValue("mock_access_token"),
    signRefreshToken: vi.fn().mockReturnValue("mock_refresh_token"),
    verifyRefreshToken: vi.fn(),
}));

vi.mock("../../lib/mailer.js", () => ({
    sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
}));


import { db } from "../../db/index.js";
import bcrypt from "bcryptjs";
import { registerUser, loginUser, requestPasswordReset, resetPassword } from "../authService.js";
import { sendPasswordResetEmail } from "../../lib/mailer.js";


describe("registerUser", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("throws ConflictError if email already exists", async () => {
        // ARRANGE: make db.select return a fake existing user
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([{ id: "existing-id" }]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        // ACT + ASSERT
        await expect(
            registerUser("existing@test.com", "password123")
        ).rejects.toThrow(ConflictError);  // which error class?
    });

    it("hashes the password before saving", async () => {
        // ARRANGE: email doesn't exist (empty array)
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([]),  // ← empty = no existing user
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        vi.mocked(bcrypt.hash).mockResolvedValue("hashed_password" as never);

        const mockInsert = {
            values: vi.fn().mockReturnThis(),
            returning: vi.fn().mockResolvedValue([
                { id: "new-id", email: "new@test.com", role: "user" },
            ]),
        };
        vi.mocked(db.insert).mockReturnValue(mockInsert as any);

        // ACT
        await registerUser("new@test.com", "password123");

        // ASSERT — was bcrypt.hash called with the right arguments?
        expect(bcrypt.hash).toHaveBeenCalledWith("password123", 10);  // password, salt rounds
    });

    it("returns tokens and user data after registering", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        vi.mocked(bcrypt.hash).mockResolvedValue("hashed_password" as never);

        const mockInsert = {
            values: vi.fn().mockReturnThis(),
            returning: vi.fn().mockResolvedValue([
                { id: "new-id", email: "new@test.com", role: "user" },
            ]),
        };
        vi.mocked(db.insert).mockReturnValue(mockInsert as any);

        const result = await registerUser("new@test.com", "password123");

        expect(result).toMatchObject({
            accessToken: "mock_access_token",
            refreshToken: "mock_refresh_token",
            user: { id: "new-id", email: "new@test.com", role: "user" },
        });
    });
});

describe("loginUser", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("throws UnauthorizedError when the email is not found", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        await expect(loginUser("missing@test.com", "password123")).rejects.toThrow(
            UnauthorizedError
        );
    });

    it("throws UnauthorizedError when the password is incorrect", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([
                {
                    id: "user-id",
                    email: "user@test.com",
                    passwordHash: "hashed_password",
                    role: "user",
                    currentRefreshTokenId: null,
                },
            ]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

        await expect(loginUser("user@test.com", "wrong-password")).rejects.toThrow(
            UnauthorizedError
        );
    });

    it("returns tokens and updates the refresh token id on successful login", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([
                {
                    id: "user-id",
                    email: "user@test.com",
                    passwordHash: "hashed_password",
                    role: "user",
                    currentRefreshTokenId: null,
                },
            ]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

        const mockUpdate = {
            set: vi.fn().mockReturnThis(),
            where: vi.fn().mockResolvedValue(undefined),
        };
        vi.mocked(db.update).mockReturnValue(mockUpdate as any);

        const result = await loginUser("user@test.com", "password123");

        expect(bcrypt.compare).toHaveBeenCalledWith("password123", "hashed_password");
        expect(db.update).toHaveBeenCalled();
        expect(result).toMatchObject({
            accessToken: "mock_access_token",
            refreshToken: "mock_refresh_token",
            user: { id: "user-id", email: "user@test.com", role: "user" },
        });
    });
});

describe("password reset flow", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("silently returns without sending email when user does not exist", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        await expect(requestPasswordReset("missing@test.com")).resolves.toBeUndefined();
        expect(sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it("stores hashed token and sends reset link for valid email user", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([
                {
                    id: "user-123",
                    email: "user@test.com",
                    passwordHash: "bcrypt_hash",
                    isSuspended: false,
                },
            ]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        const mockUpdate = {
            set: vi.fn().mockReturnThis(),
            where: vi.fn().mockResolvedValue(undefined),
        };
        vi.mocked(db.update).mockReturnValue(mockUpdate as any);

        const mockInsert = {
            values: vi.fn().mockResolvedValue(undefined),
        };
        vi.mocked(db.insert).mockReturnValue(mockInsert as any);

        await requestPasswordReset("user@test.com");

        expect(db.insert).toHaveBeenCalled();
        expect(sendPasswordResetEmail).toHaveBeenCalledWith(
            "user@test.com",
            expect.stringMatching(/\/reset-password\?token=[a-f0-9]{64}$/)
        );
    });

    it("throws ValidationError when reset token is invalid or expired", async () => {
        const mockSelect = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([]),
        };
        vi.mocked(db.select).mockReturnValue(mockSelect as any);

        await expect(resetPassword("bad_token", "newpassword123")).rejects.toThrow(
            ValidationError
        );
    });

    it("updates password, marks token used, and revokes refresh token in transaction", async () => {
        const mockSelectToken = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([{ id: "tok-1", userId: "user-123" }]),
        };
        const mockSelectUser = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([
                { id: "user-123", isSuspended: false, passwordHash: "old_hash" },
            ]),
        };
        vi.mocked(db.select)
            .mockReturnValueOnce(mockSelectToken as any)
            .mockReturnValueOnce(mockSelectUser as any);

        vi.mocked(bcrypt.hash).mockResolvedValue("new_hashed_pw" as never);

        const txUpdateToken = {
            set: vi.fn().mockReturnThis(),
            where: vi.fn().mockReturnThis(),
            returning: vi.fn().mockResolvedValue([{ id: "tok-1" }]),
        };
        const txUpdateUser = {
            set: vi.fn().mockReturnThis(),
            where: vi.fn().mockResolvedValue(undefined),
        };
        const txMock = {
            update: vi.fn()
                .mockReturnValueOnce(txUpdateToken)
                .mockReturnValueOnce(txUpdateUser),
        };
        vi.mocked((db as any).transaction).mockImplementation(async (cb: any) => cb(txMock));

        await resetPassword("valid_raw_token", "newpassword123");

        expect(bcrypt.hash).toHaveBeenCalledWith("newpassword123", 10);
        expect(txUpdateToken.set).toHaveBeenCalledWith({ usedAt: expect.any(Date) });
        expect(txUpdateUser.set).toHaveBeenCalledWith({
            passwordHash: "new_hashed_pw",
            currentRefreshTokenId: null,
        });
    });
});


