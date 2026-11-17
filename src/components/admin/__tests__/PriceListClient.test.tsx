// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "@/test/render";
import PriceListClient from "../PriceListClient";
import type { Category, Product } from "@/lib/types";

vi.mock("@/services/productService");

const categories = [
  { id: "c1", name: { tr: "Kahvaltı" }, sortOrder: 0 },
  { id: "c2", name: { tr: "Kampanya" }, sortOrder: 1 },
] as unknown as Category[];

// Tek ürün, iki kategoride: ana kategori Kahvaltı, yan kategori Kampanya.
const products = [
  {
    id: "p1",
    name: { tr: "Serpme Tabağı" },
    price: 320,
    discountPrice: null,
    timedPrice: null,
    timedStart: null,
    timedEnd: null,
    categoryIds: ["c1", "c2"],
    primaryCategoryId: "c1",
  },
] as unknown as Product[];

afterEach(() => cleanup());

async function unlock() {
  await userEvent.click(screen.getByRole("button", { name: /Kilitli/ }));
}

function groupOf(title: string) {
  return screen.getByRole("heading", { name: new RegExp(title + "$") }).parentElement as HTMLElement;
}

describe("PriceListClient: ana ve yan kategori", () => {
  it("ürün iki kategoride de görünür; fiyat yalnızca ana kategorideki satırda düzenlenir", async () => {
    renderAdmin(<PriceListClient initialProducts={products} categories={categories} />);
    await unlock();

    const [primaryPrice] = within(groupOf("Kahvaltı")).getAllByRole("spinbutton") as HTMLInputElement[];
    const [secondaryPrice] = within(groupOf("Kampanya")).getAllByRole("spinbutton") as HTMLInputElement[];
    expect(primaryPrice.disabled).toBe(false);
    expect(secondaryPrice.disabled).toBe(true);
    expect(secondaryPrice.value).toBe("320");
  });

  it("ana kategoride fiyat değişince yan kategorideki satır da aynı değeri gösterir", async () => {
    renderAdmin(<PriceListClient initialProducts={products} categories={categories} />);
    await unlock();

    const [primaryPrice] = within(groupOf("Kahvaltı")).getAllByRole("spinbutton") as HTMLInputElement[];
    await userEvent.clear(primaryPrice);
    await userEvent.type(primaryPrice, "350");

    const [secondaryPrice] = within(groupOf("Kampanya")).getAllByRole("spinbutton") as HTMLInputElement[];
    expect(secondaryPrice.value).toBe("350");
  });

  it("yan kategorideki satır, fiyatın ana kategoriden geldiğini söyler ve seçilemez", async () => {
    renderAdmin(<PriceListClient initialProducts={products} categories={categories} />);
    await unlock();

    const secondary = groupOf("Kampanya");
    expect(within(secondary).getByText(/fiyat ana kategoriden \(Kahvaltı\) gelir/)).toBeTruthy();
    const rowBox = within(secondary).getByRole("checkbox", { name: "Ürünü seç" }) as HTMLInputElement;
    expect(rowBox.disabled).toBe(true);
  });
});
