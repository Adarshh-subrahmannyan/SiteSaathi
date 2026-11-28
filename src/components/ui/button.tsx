import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-45 motion-safe:active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-[#12131a] shadow-sm hover:bg-primary-container",
        secondary:
          "border border-outline-variant/60 bg-surface-container-high text-foreground hover:bg-surface-container-highest",
        outline:
          "border border-outline-variant bg-transparent text-foreground hover:bg-surface-container-high",
        ghost:
          "text-muted hover:bg-surface-container-high hover:text-foreground",
        danger:
          "bg-error-container text-on-error-container shadow-sm hover:bg-error-container/90 focus-visible:outline-danger",
        "danger-outline":
          "border border-danger/45 bg-transparent text-danger hover:bg-error-container/30 focus-visible:outline-danger",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 rounded-lg px-3 text-xs",
        lg: "min-h-12 px-5 text-sm",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        type={asChild ? undefined : type}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
