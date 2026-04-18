import { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface CardProps {
  className?: string;
  children: ReactNode;
  hover?: boolean;
}

export function Card({ className, children, hover = false }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-6 shadow-sm",
        hover && "transition-all duration-200 hover:shadow-md hover:border-foreground/20",
        className
      )}
    >
      {children}
    </div>
  );
}
