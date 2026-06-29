import React from "react";
import { cn } from "@/lib/utils";

type TextInputSize = "regular" | "sm";

const baseClasses =
  "w-full rounded-lg border border-[hsl(0_0%_90%)] bg-background text-sm text-foreground placeholder:text-muted-foreground transition-colors outline-none " +
  "focus:border-brand focus:ring-[3px] focus:ring-brand/20 " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

const inputSizeClasses: Record<TextInputSize, string> = {
  regular: "px-4 py-2",
  sm: "px-3 py-1.5 text-xs",
};

export interface TextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: TextInputSize;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ className, size = "regular", type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(baseClasses, inputSizeClasses[size], className)}
        {...props}
      />
    );
  },
);
TextInput.displayName = "TextInput";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  size?: TextInputSize;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, size = "regular", ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          baseClasses,
          inputSizeClasses[size],
          "min-h-[80px] resize-y py-2.5 leading-relaxed",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";
