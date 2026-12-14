"use client";

import { createContext, useContext } from "react";

export type AdminWorkspaceMode = "live" | "local";

const AdminWorkspaceContext = createContext<AdminWorkspaceMode>("live");

export function AdminWorkspaceProvider({
  mode,
  children,
}: {
  mode: AdminWorkspaceMode;
  children: React.ReactNode;
}) {
  return (
    <AdminWorkspaceContext.Provider value={mode}>
      {children}
    </AdminWorkspaceContext.Provider>
  );
}

export function useAdminWorkspaceMode(): AdminWorkspaceMode {
  return useContext(AdminWorkspaceContext);
}
