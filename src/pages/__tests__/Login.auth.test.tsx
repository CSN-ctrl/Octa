import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "../Login";
import { useWallet } from "@/contexts/WalletContext";

const mockResetPasswordForEmail = vi.fn();
const mockGetSession = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockUpdateUser = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: (...args: any[]) => mockGetSession(...args),
      signInWithPassword: (...args: any[]) => mockSignInWithPassword(...args),
      signUp: (...args: any[]) => mockSignUp(...args),
      resetPasswordForEmail: (...args: any[]) => mockResetPasswordForEmail(...args),
      updateUser: (...args: any[]) => mockUpdateUser(...args),
    },
  },
}));

vi.mock("@/contexts/WalletContext", () => ({
  useWallet: vi.fn(() => ({
    address: null,
    isConnected: false,
  })),
}));

vi.mock("@/lib/golden-path", () => ({
  resolveGoldenPathRedirectForSession: vi.fn().mockResolvedValue("/dashboard"),
}));

vi.mock("@/lib/affiliate-service", () => ({
  getAndStoreAffiliateCode: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/app-origin", () => ({
  getEmailConfirmationRedirectUrl: () => "https://www.sarakt.com/email-verified",
  getPasswordResetRedirectUrl: () => "https://www.sarakt.com/reset-password",
}));

vi.mock("@/components/WalletConnectButton", () => ({
  WalletConnectButton: () => <button type="button">Connect Wallet</button>,
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("Login auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useWallet).mockReturnValue({
      address: null,
      isConnected: false,
    } as ReturnType<typeof useWallet>);
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { email: "user@test.com", user_metadata: {} } },
      error: null,
    });
    mockSignUp.mockResolvedValue({
      data: { user: { email: "new@test.com" } },
      error: null,
    });
    mockUpdateUser.mockResolvedValue({ error: null });
  });

  it("sends forgot password email", async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "user@test.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Forgot Password\?/i }));

    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalled();
    });
  });

  it("requires email before forgot password", async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /Forgot Password\?/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter your email to reset password/i)).toBeInTheDocument();
    });
    expect(mockResetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("signs in with email and password", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "user@test.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Sign In$/i }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "user@test.com",
        password: "password123",
      });
    });
  });

  it("creates account without a connected wallet", async () => {
    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "new@test.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm your password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree to the Terms/i }));
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "new@test.com",
        password: "password123",
        options: {
          emailRedirectTo: "https://www.sarakt.com/email-verified",
        },
      });
    });
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("links wallet metadata on signup when connected", async () => {
    vi.mocked(useWallet).mockReturnValue({
      address: "0xAbCdEf0123456789012345678901234567890AbCd",
      isConnected: true,
    } as ReturnType<typeof useWallet>);

    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Login />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "wallet@test.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm your password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /I agree to the Terms/i }));
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            data: { wallet_address: "0xabcdef0123456789012345678901234567890abcd" },
          }),
        })
      );
    });
    expect(mockUpdateUser).toHaveBeenCalled();
  });
});
