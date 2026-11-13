// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminLangProvider } from "@/lib/admin-i18n";
import * as authService from "@/services/authService";
import ForgotPasswordPage from "../forgot-password/page";
import ResetPasswordPage from "../reset-password/page";

vi.mock("@/services/authService");
let token: string | null = "abc";
vi.mock("next/navigation", () => ({ useSearchParams: () => ({ get: () => token }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  token = "abc";
});

const wrap = (ui: React.ReactElement) => render(<AdminLangProvider>{ui}</AdminLangProvider>);

describe("şifre sıfırlama sayfaları", () => {
  it("unutma sayfası e-postayı gönderir ve hesap bilgisi sızdırmayan mesaj gösterir", async () => {
    vi.mocked(authService.forgotPassword).mockResolvedValue();
    const { container } = wrap(<ForgotPasswordPage />);
    await userEvent.type(container.querySelector("input")!, " kisi@test.dev ");
    await userEvent.click(screen.getByRole("button", { name: "Bağlantı gönder" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());
    expect(authService.forgotPassword).toHaveBeenCalledWith("kisi@test.dev");
  });

  it("sıfırlama sayfası eşleşmeyen şifreleri göndermez", async () => {
    const { container } = wrap(<ResetPasswordPage />);
    const [a, b] = container.querySelectorAll("input");
    await userEvent.type(a, "yenisifre123");
    await userEvent.type(b, "baskasifre123");
    await userEvent.click(screen.getByRole("button", { name: "Şifreyi değiştir" }));
    expect(screen.getByText("Şifreler aynı değil.")).toBeTruthy();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it("bağlantıdaki anahtarla yeni şifreyi gönderir", async () => {
    vi.mocked(authService.resetPassword).mockResolvedValue();
    const { container } = wrap(<ResetPasswordPage />);
    const [a, b] = container.querySelectorAll("input");
    await userEvent.type(a, "yenisifre123");
    await userEvent.type(b, "yenisifre123");
    await userEvent.click(screen.getByRole("button", { name: "Şifreyi değiştir" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());
    expect(authService.resetPassword).toHaveBeenCalledWith("abc", "yenisifre123");
  });

  it("anahtar yoksa form yerine uyarı gösterir", () => {
    token = null;
    wrap(<ResetPasswordPage />);
    expect(screen.getByText("Bağlantı eksik ya da geçersiz.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Şifreyi değiştir" })).toBeNull();
  });
});
