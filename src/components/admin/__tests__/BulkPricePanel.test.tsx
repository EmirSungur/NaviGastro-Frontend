// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminLangProvider } from "@/lib/admin-i18n";
import BulkPricePanel, { type PriceInput } from "../BulkPricePanel";

const blank = { timedPrice: "", timedStart: "", timedEnd: "" };
const inputs: Record<string, PriceInput> = {
  p1: { price: "100", discount: "90", ...blank },
  p2: { price: "50", discount: "", ...blank },
  p3: { price: "20", discount: "", timedPrice: "15", timedStart: "15:00", timedEnd: "18:00" },
};

afterEach(cleanup);

function setup(selected: string[]) {
  const onApply = vi.fn();
  const onSelectAll = vi.fn();
  const onClearSelection = vi.fn();
  render(
    <AdminLangProvider>
      <BulkPricePanel selectedIds={new Set(selected)} inputs={inputs} onApply={onApply} onSelectAll={onSelectAll} onClearSelection={onClearSelection} disabled={false} />
    </AdminLangProvider>,
  );
  return { onApply, onSelectAll, onClearSelection };
}

const percentBox = () => screen.getByPlaceholderText("+10 veya -5");
const applyButton = () => screen.getByRole("button", { name: "Uygula" }) as HTMLButtonElement;
const hhButton = () => screen.getByRole("button", { name: "Happy hour uygula" }) as HTMLButtonElement;
const openHappyHour = () => userEvent.click(screen.getByRole("tab", { name: /Happy hour/ }));

async function fillHappyHour(percent: string, start: string, end: string) {
  await openHappyHour();
  await userEvent.type(screen.getByPlaceholderText("20"), percent);
  const [from, to] = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="time"]'));
  await userEvent.type(from, start);
  await userEvent.type(to, end);
}

describe("BulkPricePanel: zam / indirim", () => {
  it("yalnızca seçili ürünlere uygular; indirimli fiyat da aynı oranda değişir", async () => {
    const { onApply } = setup(["p1", "p2"]);
    await userEvent.type(percentBox(), "10");
    await userEvent.click(applyButton());
    expect(onApply).toHaveBeenCalledWith({
      p1: { ...inputs.p1, price: "110", discount: "99" },
      p2: { ...inputs.p2, price: "55" },
      p3: inputs.p3, // seçili değil: dokunulmadı
    });
    expect(screen.getByText(/2 ürünün fiyatı taslakta güncellendi/)).toBeTruthy();
  });

  it("ürün seçilmeden uygulanamaz ve seçili sayısını gösterir", () => {
    setup([]);
    expect(screen.getByText("0 ürün seçili")).toBeTruthy();
    expect(applyButton().disabled).toBe(true);
    return openHappyHour().then(() => expect(hhButton().disabled).toBe(true));
  });

  it("geçersiz yüzdeyi reddeder", async () => {
    const { onApply } = setup(["p1"]);
    await userEvent.type(percentBox(), "abc");
    await userEvent.click(applyButton());
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText("Geçerli bir yüzde girin (ör. +10 ya da -5).")).toBeTruthy();
  });

  it("Tümünü seç ve Seçimi temizle düğmeleri çalışır", async () => {
    const { onSelectAll, onClearSelection } = setup(["p1"]);
    await userEvent.click(screen.getByRole("button", { name: "Tümünü seç" }));
    await userEvent.click(screen.getByRole("button", { name: "Seçimi temizle" }));
    expect(onSelectAll).toHaveBeenCalled();
    expect(onClearSelection).toHaveBeenCalled();
  });
});

describe("BulkPricePanel: happy hour", () => {
  it("seçili ürünlere indirimli zamanlı fiyat ve saat aralığı yazar", async () => {
    const { onApply } = setup(["p1", "p2"]);
    await fillHappyHour("20", "15:00", "18:00");
    await userEvent.click(hhButton());
    expect(onApply).toHaveBeenCalledWith({
      p1: { ...inputs.p1, timedPrice: "80", timedStart: "15:00", timedEnd: "18:00" },
      p2: { ...inputs.p2, timedPrice: "40", timedStart: "15:00", timedEnd: "18:00" },
      p3: inputs.p3,
    });
  });

  it("geçersiz yüzde ya da eksik/aynı saatte uygulamaz", async () => {
    const { onApply } = setup(["p1"]);
    await fillHappyHour("120", "15:00", "18:00");
    await userEvent.click(hhButton());
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByText(/İndirim yüzdesi 1-99 arası olmalı/)).toBeTruthy();
  });

  it("tüm happy hour'ları seçimden bağımsız kaldırır", async () => {
    const { onApply } = setup([]);
    await openHappyHour();
    await userEvent.click(screen.getByRole("button", { name: "Tüm happy hour'ları kaldır" }));
    expect(onApply).toHaveBeenCalledWith({ ...inputs, p3: { price: "20", discount: "", ...blank } });
  });

  it("happy hour'u seçili ürünlerden kaldırır", async () => {
    const { onApply } = setup(["p3"]);
    await openHappyHour();
    await userEvent.click(screen.getByRole("button", { name: "Seçililerden kaldır" }));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ p3: { price: "20", discount: "", ...blank } }));
  });
});
