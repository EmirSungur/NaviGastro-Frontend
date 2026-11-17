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
// Kırpma penceresi yalnızca aldığı oranı göstersin: gerçek bileşen tarayıcı ölçülerine ihtiyaç duyar.
vi.mock("../ImageCropModal", () => ({
  default: ({ aspect }: { aspect: number }) => <div data-testid="crop" data-aspect={aspect} />,
}));

const cats = [
  { id: "c1", name: { tr: "Çorbalar", en: "Soups" }, sortOrder: 0, isWide: false, autoImage: false, imageUrl: null },
  { id: "c2", name: { tr: "Tatlılar" }, sortOrder: 3, isWide: false, autoImage: false, imageUrl: null },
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

  async function pickImage(container: HTMLElement) {
    await userEvent.click(screen.getByRole("button", { name: /Görsel Yükle/ }));
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    await userEvent.upload(input, new File(["x"], "a.jpg", { type: "image/jpeg" }));
  }

  it("normal kategoride görsel 5:4 kırpılır", async () => {
    const { container } = renderAdmin(<CategoriesClient initialCategories={cats} />);
    await openAddForm();
    await pickImage(container);
    expect(screen.getByTestId("crop").getAttribute("data-aspect")).toBe("1.25");
  });

  it("Duble Kart açıkken görsel 2,5:1 kırpılır", async () => {
    const { container } = renderAdmin(<CategoriesClient initialCategories={cats} />);
    await openAddForm();
    await userEvent.click(screen.getAllByRole("switch")[0]); // Duble Kart anahtarı ilk sırada
    await pickImage(container);
    expect(screen.getByTestId("crop").getAttribute("data-aspect")).toBe("2.5");
  });

  it("fotoğrafı ürünlerden otomatik oluştur açıkken autoImage true gönderilir", async () => {
    vi.mocked(categoryService.create).mockResolvedValue({} as Category);
    vi.mocked(categoryService.list).mockResolvedValue(cats);
    renderAdmin(<CategoriesClient initialCategories={cats} />);
    await openAddForm();
    await userEvent.click(screen.getByRole("switch", { name: /Fotoğrafı ürünlerden otomatik oluştur/ }));
    await userEvent.type(screen.getByPlaceholderText("Kategori adı (TR) *"), "Kampanya");
    await userEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    await waitFor(() => expect(categoryService.create).toHaveBeenCalled());
    expect(categoryService.create).toHaveBeenCalledWith("demo", expect.objectContaining({ autoImage: true }));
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
