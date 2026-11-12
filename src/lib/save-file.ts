/**
 * Dosyayı kullanıcının seçeceği yere kaydetme.
 *
 * Tarayıcı "Farklı kaydet" penceresini destekliyorsa (Chrome, Edge) klasörü ve dosya adını kullanıcı seçer;
 * desteklemiyorsa (ör. Firefox, Safari) normal indirme olarak tarayıcının indirme klasörüne iner.
 *
 * Konum penceresi kullanıcının tıklamasından hemen sonra açılmak zorundadır (tarayıcı kuralı). Bu yüzden önce
 * {@link pickSaveTarget} çağrılır (tıklamayla birlikte), dosya sonra indirilir ve {@link SaveTarget.write} ile yazılır.
 */
interface FileHandleLike {
  createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
}

interface SaveFilePickerWindow {
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types?: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<FileHandleLike>;
}

export interface SaveTarget {
  /** Dosyayı seçilen yere yazar. "saved": seçilen konuma yazıldı, "downloaded": tarayıcı indirmesi başlatıldı. */
  write: (blob: Blob) => Promise<"saved" | "downloaded">;
}

/**
 * Kaydedilecek yeri seçtirir. Kullanıcı pencereyi kapatırsa null döner (vazgeçti, hata değil).
 * Konum seçimini desteklemeyen tarayıcılarda anında bir "indirme" hedefi döner.
 */
export async function pickSaveTarget(
  suggestedName: string,
  mime = "application/zip",
  extension = ".zip",
): Promise<SaveTarget | null> {
  const picker = (window as unknown as SaveFilePickerWindow).showSaveFilePicker;

  if (picker) {
    try {
      const handle = await picker.call(window, {
        suggestedName,
        types: [{ description: "ZIP", accept: { [mime]: [extension] } }],
      });
      return {
        write: async (blob) => {
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          return "saved";
        },
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return null;
      throw err;
    }
  }

  return {
    write: async (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = suggestedName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return "downloaded";
    },
  };
}
