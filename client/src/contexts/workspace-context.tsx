import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

export type Workspace = {
  id: string;
  name: string;
  createdAt: string;
};

type WorkspaceContextType = {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
  isLoading: boolean;
};

export const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const stored = window.localStorage.getItem("ag.activeWorkspaceId");
    if (!stored) return null;
    return stored;
  });
  const { data: rawWorkspaces = [], isLoading } = useQuery<Workspace[]>({
    queryKey: ["/api/workspaces"],
  });

  const workspaces = useMemo(() => rawWorkspaces, [rawWorkspaces]);

  const activeWorkspaceId = selectedId ?? workspaces[0]?.id ?? null;
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
  const setActiveWorkspaceId = (id: string) => setSelectedId(id);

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
