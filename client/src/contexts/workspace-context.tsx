import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

export type Workspace = {
  id: number;
  name: string;
  createdAt: string;
};

type WorkspaceContextType = {
  workspaces: Workspace[];
  activeWorkspaceId: number | null;
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: number) => void;
  isLoading: boolean;
};

export const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    const stored = window.localStorage.getItem("ag.activeWorkspaceId");
    if (!stored) return null;
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? parsed : null;
  });
  const { data: rawWorkspaces = [], isLoading } = useQuery<Workspace[]>({
    queryKey: ["/api/workspaces"],
  });

  const workspaces = useMemo(() => rawWorkspaces, [rawWorkspaces]);

  const activeWorkspaceId = selectedId ?? workspaces[0]?.id ?? null;
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
  const setActiveWorkspaceId = (id: number) => setSelectedId(id);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    window.localStorage.setItem("ag.activeWorkspaceId", String(activeWorkspaceId));
  }, [activeWorkspaceId]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspaceId,
        activeWorkspace,
        setActiveWorkspaceId,
        isLoading,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
