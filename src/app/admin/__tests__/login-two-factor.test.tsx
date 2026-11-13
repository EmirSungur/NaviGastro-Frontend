// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminLangProvider } from "@/lib/admin-i18n";
import * as authService from "@/services/authService";
import LoginPage from "../login/page";

vi.mock("@/services/authService");
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderPage = () => render(<AdminLangProvider><LoginPage /></AdminLangProvider>);

async function submitPassword() {
  await userEvent.type(document.getElementById("login-identifier")!, "ahmet@test.dev");
  await userEvent.type(document.getElementById("login-password")!, "gizli1234");
  await userEvent.click(screen.getByRole("button", { name: "Giriş Yap" }));
}

describe("giriş: iki aşamalı doğrulama", () => {
  it("2FA yoksa doğrudan panele yönlendirir", async () => {
    vi.mocked(authService.login).mockResolvedValue({ role: "RESTAURANT_ADMIN", twoFactorRequired: false } as never);
    renderPage();
    await submitPassword();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
    expect(screen.queryByLabelText("Kod")).toBeNull();
  });

  it("2FA açıksa kod ister; doğru kodla panele geçer", async () => {
    vi.mocked(authService.login).mockResolvedValue({ twoFactorRequired: true, challenge: "ch-1" } as never);
    vi.mocked(authService.loginWithTwoFactor).mockResolvedValue({ role: "SUPER_ADMIN", twoFactorRequired: false } as never);
    renderPage();
    await submitPassword();

    const code = await screen.findByLabelText("Kod");
    expect(push).not.toHaveBeenCalled();
    await userEvent.type(code, "123456");
    await userEvent.click(screen.getByRole("button", { name: "Doğrula" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/superadmin"));
    expect(authService.loginWithTwoFactor).toHaveBeenCalledWith("ch-1", "123456");
  });

  it("Geri dön parola adımına döndürür", async () => {
    vi.mocked(authService.login).mockResolvedValue({ twoFactorRequired: true, challenge: "ch-1" } as never);
    renderPage();
    await submitPassword();
    await userEvent.click(await screen.findByRole("button", { name: "Geri dön" }));
    expect(document.getElementById("login-identifier")).toBeTruthy();
  });
});
