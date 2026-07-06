import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PasswordToggleProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "aria-label"
> & {
  visible: boolean;
  onToggle: () => void;
};

export function PasswordToggle({ visible, onToggle, ...props }: PasswordToggleProps) {
  const Icon = visible ? EyeOff : Eye;
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={onToggle}
      aria-label={visible ? "Hide password" : "Show password"}
      {...props}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
