import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/icon-button";

export function ThemeToggle() {
  return (
    <IconButton onClick={() => {}} aria-label="Toggle theme">
      <Sun className="h-[1.2rem] w-[1.2rem]" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem]" />
    </IconButton>
  );
}
