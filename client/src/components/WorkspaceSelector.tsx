import { Building2, ChevronDown } from "lucide-react";
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
} from "@/components/dropdown";
import { useWorkspace } from "@/contexts/workspace-context";

export function WorkspaceSelector() {
  const { workspaces, activeWorkspace, activeWorkspaceId, setActiveWorkspaceId, isLoading } = useWorkspace();

  if (isLoading || workspaces.length === 0) return null;

  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 h-14 w-full border-b border-border px-[14px] hover:bg-muted/30 transition-colors cursor-pointer outline-none"
        >
          <Building2 size={16} className="shrink-0 text-muted-foreground" />
          <span className="text-sm font-medium truncate flex-1 text-left leading-snug">
            {activeWorkspace?.name || "Select workspace"}
          </span>
          <ChevronDown size={14} className="shrink-0 text-muted-foreground/60" />
        </button>
      </DropdownTrigger>
      <DropdownContent align="start" sideOffset={0} className="w-[196px] min-w-0 ml-px rounded-none border-t-0">
        {workspaces.map((w) => (
          <DropdownItem
            key={w.id}
            selected={w.id === activeWorkspaceId}
            onClick={() => setActiveWorkspaceId(w.id)}
          >
            {w.name}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}
