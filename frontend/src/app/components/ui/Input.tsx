import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "../../lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="space-y-2">
        {label && <label className="block text-sm text-foreground">{label}</label>}
        <input
          ref={ref}
          className={cn(
            "w-full rounded-lg border border-border bg-card px-4 py-2.5 transition-all",
            "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/10",
            "placeholder:text-muted-foreground",
            error && "border-destructive",
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
