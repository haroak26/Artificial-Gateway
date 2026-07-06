import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  return (
    <Button variant="outline" size="icon-sm" onClick={() => {}} aria-label="Toggle theme">
      <Sun className="h-[1.2rem] w-[1.2rem]" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem]" />
    </Button>
  );
}
