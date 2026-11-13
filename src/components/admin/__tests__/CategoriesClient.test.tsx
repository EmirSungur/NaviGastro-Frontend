// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "@/test/render";
import CategoriesClient from "../CategoriesClient";
import * as categoryService from "@/services/categoryService";
import type { Category } from "@/lib/types";

vi.mock("@/services/categoryService");
vi.mock("@/services/uploadService");

const cats = [
  { id: "c1", name: { tr: "Çorbalar", en: "Soups" }, sortOrder: 0, isWide: false, imageUrl: null },
  { id: "c2", name: { tr: "Tatlılar" }, sortOrder: 3, isWide: false, imageUrl: null },
] as unknown as Category[];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function openAddForm() {
  await userEvent.click(screen.getByRole("button", { name: /Kilitli/ }));
  await userEvent.click(screen.getByRole("button", { name: /Yeni/ }));
}

describe("CategoriesClient", () => {
  it("kategorileri listeler; düzenleme kilitliyken yeni ekleme kapalıdır", () => {
    renderAdmin(<CategoriesClient initialCategories={cats} />);
    expect(screen.getByText("Çorbalar")).toBeTruthy();
    expect(screen.getByText("Tatlılar")).toBeTruthy();
    expect((screen.getByRole("button", { name: /Yeni/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("kilit açılınca yeni kategoriyi son sıraya ekler ve listeyi yeniler", async () => {
    vi.mocked(categoryService.create).mockResolvedValue({} as Category);
    vi.mocked(categoryService.list).mockResolvedValue(cats);
    renderAdmin(<CategoriesClient initialCategories={cats} />);
    await openAddForm();

    const save = screen.getByRole("button", { name: "Kaydet" });
    expect((save as HTMLButtonElement).disabled).toBe(true); // Türkçe ad boşken kaydedilemez
    await userEvent.type(screen.getByPlaceholderText("Kategori adı (TR) *"), " Salatalar ");
    await userEvent.click(save);

    await waitFor(() => expect(categoryService.list).toHaveBeenCalledWith("demo"));
    expect(categoryService.create).toHaveBeenCalledWith(
      "demo",
      expect.objectContaining({ name: { tr: "Salatalar", en: null, ru: null, de: null }, sortOrder: 4, isWide: false }),
    );
  });

  it("kayıt hatasında formu açık bırakır ve listeyi yenilemez", async () => {
    vi.mocked(categoryService.create).mockRejectedValue(new Error("boom"));
    renderAdmin(<CategoriesClient initialCategories={cats} />);
    await openAddForm();
    await userEvent.type(screen.getByPlaceholderText("Kategori adı (TR) *"), "X");
    await userEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    await waitFor(() => expect(categoryService.create).toHaveBeenCalled());
    expect(screen.getByPlaceholderText("Kategori adı (TR) *")).toBeTruthy();
    expect(categoryService.list).not.toHaveBeenCalled();
  });
});
