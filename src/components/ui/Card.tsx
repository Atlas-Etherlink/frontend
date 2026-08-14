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
  const baseStyles = "rounded-3xl border border-border transition-all";

  const variants = {
    default: "bg-surface shadow-pill",
    surface: "bg-surface-secondary/40",
    interactive:
      "bg-surface shadow-pill hover:border-primary/20 hover:shadow-lg hover:-translate-y-0.5",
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
