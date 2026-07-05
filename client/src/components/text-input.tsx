import React from "react";
import { cn } from "@/lib/utils";

type TextInputSize = "small" | "regular";
type TextInputSizeInput = TextInputSize | "sm" | "xs" | "md";

const sizeAlias: Record<string, TextInputSize> = {
  xs: "small",
  sm: "small",
  md: "regular",
};

const resolveSize = (size?: string): TextInputSize =>
  (size && sizeAlias[size]) || (size as TextInputSize) || "regular";

const sizeClasses: Record<TextInputSize, string> = {
  small: "h-8 px-3 text-xs rounded-md",
  regular: "h-10 px-4 py-2 text-sm rounded-lg",
};

const baseClasses =
  "w-full font-sans text-foreground placeholder:text-muted-foreground border border-input bg-background transition-colors outline-none " +
  "focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30 " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

export interface TextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: TextInputSizeInput;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  ({ className, size = "regular", type = "text", ...props }, ref) => {
    const resolvedSize = resolveSize(size);
    return (
      <input
        ref={ref}
        type={type}
        className={cn(baseClasses, sizeClasses[resolvedSize], className)}
        {...props}
      />
    );
  },
);
TextInput.displayName = "TextInput";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  size?: TextInputSizeInput;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, size = "regular", ...props }, ref) => {
    const resolvedSize = resolveSize(size);
    return (
      <textarea
        ref={ref}
        className={cn(
          baseClasses,
          sizeClasses[resolvedSize],
          "min-h-[80px] resize-y leading-relaxed",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";