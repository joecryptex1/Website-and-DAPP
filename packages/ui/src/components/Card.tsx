import { forwardRef, HTMLAttributes } from "react";
import { BaseComponentProps } from "../types";

export interface CardProps extends HTMLAttributes<HTMLDivElement>, BaseComponentProps {
  variant?: "default" | "elevated" | "outlined";
  padding?: "none" | "sm" | "md" | "lg";
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ children, className = "", variant = "default", padding = "md", ...props }, ref) => {
    const baseClasses = "rounded-lg";

    const variantClasses = {
      default: "bg-white dark:bg-gray-800",
      elevated: "bg-white dark:bg-gray-800 shadow-lg",
      outlined: "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700",
    };

    const paddingClasses = {
      none: "",
      sm: "p-3",
      md: "p-6",
      lg: "p-8",
    };

    const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${paddingClasses[padding]} ${className}`.trim();

    return (
      <div ref={ref} className={combinedClasses} {...props}>
        {children}
      </div>
    );
  },
);

Card.displayName = "Card";
