import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "default" | "surface" | "interactive";
}

export function Card({
  variant = "default",
  className = "",
  children,
  ...props
}: CardProps) {
  const baseStyles = "rounded-lg border border-border transition-colors duration-150";

  const variants = {
    default: "bg-surface",
    surface: "bg-surface-muted",
    interactive:
      "bg-surface hover:border-primary/30",
  };

  return (
    <div
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
