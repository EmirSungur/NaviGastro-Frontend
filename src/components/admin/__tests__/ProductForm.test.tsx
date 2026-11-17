// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAdmin } from "@/test/render";
import ProductForm from "../ProductForm";
import * as productService from "@/services/productService";
import type { Category, Product } from "@/lib/types";

vi.mock("@/services/productService");
vi.mock("@/services/uploadService");

const categories = [{ id: "c1", name: { tr: "Çorbalar" }, sortOrder: 0 }] as unknown as Category[];

function setup(product: Product | null = null, allProducts: Product[] = []) {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  const ui = renderAdmin(
    <ProductForm product={product} categories={categories} allergens={[]} tags={[]} allProducts={allProducts} onClose={onClose} onSaved={onSaved} />,
  );
  const [name] = screen.getAllByRole("textbox");
  const [price, discount] = ui.container.ownerDocument.querySelectorAll<HTMLInputElement>('input[type="number"]');
  const save = screen.getByRole("button", { name: "Kaydet" });
  return { onSaved, onClose, name, price, discount, save };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ProductForm", () => {
  it("fiyat yoksa kaydetmez ve uyarır", async () => {
    const { save, name } = setup();
    await userEvent.type(name, "Mercimek");
    await userEvent.click(save);
    expect(screen.getByText("Ürün adı ve fiyat zorunludur.")).toBeTruthy();
    expect(productService.create).not.toHaveBeenCalled();
  });

  it("indirimli fiyat normal fiyattan düşük değilse reddeder", async () => {
    const { save, name, price, discount } = setup();
    await userEvent.type(name, "Mercimek");
    await userEvent.type(price, "50");
    await userEvent.type(discount, "60");
    await userEvent.click(save);
    expect(screen.getByText("İndirimli fiyat, normal fiyattan düşük olmalıdır.")).toBeTruthy();
    expect(productService.create).not.toHaveBeenCalled();
  });

  it("yeni ürünü kategorideki sıradan sonra olacak şekilde oluşturur", async () => {
    vi.mocked(productService.create).mockResolvedValue({} as Product);
    const existing = [{ id: "p1", categoryIds: ["c1"], sortOrder: 4 }] as Product[];
    const { save, name, price, discount, onSaved } = setup(null, existing);
    await userEvent.type(name, "  Mercimek  ");
    await userEvent.type(price, "45.5");
    await userEvent.type(discount, "40");
    await userEvent.click(save);

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(productService.create).toHaveBeenCalledWith(
      "demo",
      expect.objectContaining({
        name: { tr: "Mercimek", en: null, ru: null, de: null },
        price: 45.5,
        discountPrice: 40,
        categoryIds: ["c1"],
        sortOrder: 5,
        imageUrl: null,
        galleryUrls: [],
      }),
    );
  });

  it("var olan ürünü günceller", async () => {
    vi.mocked(productService.update).mockResolvedValue({} as Product);
    const product = { id: "p9", name: { tr: "Eski" }, price: 10, categoryIds: ["c1"], tagIds: [], allergenIds: [], sortOrder: 1 } as unknown as Product;
    const { save, name, onSaved } = setup(product);
    expect((name as HTMLInputElement).value).toBe("Eski");
    await userEvent.clear(name);
    await userEvent.type(name, "Yeni");
    await userEvent.click(save);
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(productService.update).toHaveBeenCalledWith(
      "demo",
      "p9",
      expect.objectContaining({ price: 10, name: expect.objectContaining({ tr: "Yeni" }) }),
    );
  });

  it("ana kategori seçilebilir: ilk kategori ana olur, \"Ana yap\" sırayı değiştirir", async () => {
    vi.mocked(productService.update).mockResolvedValue({} as Product);
    const two = [
      { id: "c1", name: { tr: "Kahvaltı" }, sortOrder: 0 },
      { id: "c2", name: { tr: "Kampanya" }, sortOrder: 1 },
    ] as unknown as Category[];
    const product = {
      id: "p7", name: { tr: "Tabak" }, price: 100, categoryIds: ["c1", "c2"], primaryCategoryId: "c1",
      tagIds: [], allergenIds: [], sortOrder: 1,
    } as unknown as Product;
    renderAdmin(<ProductForm product={product} categories={two} allergens={[]} tags={[]} allProducts={[]} onClose={vi.fn()} onSaved={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /Kahvaltı/ }));
    await userEvent.click(screen.getByRole("button", { name: "1. yap" }));
    await userEvent.click(screen.getByRole("button", { name: "Kaydet" }));

    await waitFor(() => expect(productService.update).toHaveBeenCalled());
    expect(productService.update).toHaveBeenCalledWith(
      "demo",
      "p7",
      expect.objectContaining({ categoryIds: ["c2", "c1"], primaryCategoryId: "c2" }),
    );
  });

  it("kayıt hatasında formu açık tutar", async () => {
    vi.mocked(productService.create).mockRejectedValue(new Error("boom"));
    const { save, name, price, onSaved } = setup();
    await userEvent.type(name, "Mercimek");
    await userEvent.type(price, "10");
    await userEvent.click(save);
    await waitFor(() => expect(productService.create).toHaveBeenCalled());
    await waitFor(() => expect((screen.getByRole("button", { name: "Kaydet" }) as HTMLButtonElement).disabled).toBe(false));
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("zamanlı fiyat eksikse ya da normalden pahalıysa kaydetmez", async () => {
    const { save, name, price } = setup();
    await userEvent.type(name, "Mercimek");
    await userEvent.type(price, "50");
    await userEvent.type(document.getElementById("timed-price")!, "40");
    await userEvent.click(save);
    expect(screen.getByText("Zamanlı fiyat için fiyat, başlangıç ve bitiş saati birlikte girilmeli.")).toBeTruthy();

    await userEvent.type(document.getElementById("timed-start")!, "15:00");
    await userEvent.type(document.getElementById("timed-end")!, "18:00");
    await userEvent.clear(document.getElementById("timed-price")!);
    await userEvent.type(document.getElementById("timed-price")!, "60");
    await userEvent.click(save);
    expect(screen.getByText("Zamanlı fiyat, normal fiyattan düşük olmalıdır.")).toBeTruthy();
    expect(productService.create).not.toHaveBeenCalled();
  });

  it("zamanlı fiyat ve tükendi işaretini gönderir", async () => {
    vi.mocked(productService.create).mockResolvedValue({} as Product);
    const { save, name, price, onSaved } = setup();
    await userEvent.type(name, "Mercimek");
    await userEvent.type(price, "50");
    await userEvent.type(document.getElementById("timed-price")!, "40");
    await userEvent.type(document.getElementById("timed-start")!, "15:00");
    await userEvent.type(document.getElementById("timed-end")!, "18:00");
    await userEvent.click(screen.getByRole("switch", { name: /Bugün tükendi/ }));
    await userEvent.click(save);
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(productService.create).toHaveBeenCalledWith(
      "demo",
      expect.objectContaining({ isSoldOut: true, timedPrice: 40, timedStart: "15:00", timedEnd: "18:00" }),
    );
  });

  it("Escape ile kapanır", async () => {
    const { onClose } = setup();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
