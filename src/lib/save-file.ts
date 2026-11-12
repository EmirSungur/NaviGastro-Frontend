/** Dosyayı kullanıcının seçtiği yere kaydeder ("Farklı kaydet" destekleniyorsa, yoksa normal indirme). Konum penceresi tıklamayla açılmalı: önce pickSaveTarget, sonra indirip write. */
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
  write: (blob: Blob) => Promise<"saved" | "downloaded">;
}

/** Kaydedilecek yeri seçtirir; pencere kapatılırsa null (vazgeçildi). Desteklenmeyen tarayıcıda indirme hedefi döner. */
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
