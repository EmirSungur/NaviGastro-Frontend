"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/**
 * Panelin düzenleme kilidi.
 *
 * Normal akışta her sayfa kendi kilidini yönetir (yanlışlıkla değişiklik yapmayı
 * önlemek için). Süper admin başkasının restoranını görüntülediğinde ise kilit
 * sayfaya değil, üstteki banda taşınır: tek bir yerden açılır, açılana kadar hiçbir
 * sayfada düzenleme yapılamaz.
 *
 * Bu bir güvenlik sınırı değil, kaza koruması: süper admin zaten yetkili, backend
 * isteklerini kabul eder. Amaç, destek amacıyla bakarken istemeden müşteri verisini
 * değiştirmeyi zorlaştırmak.
 */
interface EditLockValue {
  /** Süper admin, yöneticisi olmadığı bir restoranı görüntülüyor. */
  superAdminView: boolean;
  /** Bant üzerindeki kilit açık mı? superAdminView false ise anlamsızdır. */
  editingEnabled: boolean;
  setEditingEnabled: (value: boolean) => void;
}

const EditLockContext = createContext<EditLockValue>({
  superAdminView: false,
  editingEnabled: true,
  setEditingEnabled: () => {},
});

export function EditLockProvider({
  superAdminView,
  children,
}: {
  superAdminView: boolean;
  children: ReactNode;
}) {
  const [editingEnabled, setEditingEnabled] = useState(false);
  return (
    <EditLockContext.Provider value={{ superAdminView, editingEnabled, setEditingEnabled }}>
      {children}
    </EditLockContext.Provider>
  );
}

export function useEditLockBanner(): EditLockValue {
  return useContext(EditLockContext);
}

/**
 * Sayfa bileşenlerinin kilit durumu. Normalde sayfanın kendi kilidini döner;
 * süper admin görüntüleme modunda üstteki bandın kilidine bağlanır ve sayfa
 * içindeki kilit düğmesi gizlenir (`showLockButton = false`).
 */
export function useEditLock(): {
  locked: boolean;
  setLocked: (updater: boolean | ((previous: boolean) => boolean)) => void;
  showLockButton: boolean;
} {
  const { superAdminView, editingEnabled } = useEditLockBanner();
  const [pageLocked, setPageLocked] = useState(true);

  if (superAdminView) {
    return { locked: !editingEnabled, setLocked: () => {}, showLockButton: false };
  }
  return { locked: pageLocked, setLocked: setPageLocked, showLockButton: true };
}
