"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/** Düzenleme kilidi: normalde her sayfa kendi kilidini yönetir; süper admin başkasının restoranında kilit üstteki banda taşınır. Güvenlik sınırı değil, kaza koruması. */
interface EditLockValue {
  superAdminView: boolean;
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

/** Sayfanın kilit durumu; süper admin görüntülemede bandın kilidine bağlanır (showLockButton=false). */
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
