import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45 motion-safe:active:scale-[0.97]",
  {
    variants: {
      variant: {
        default: "bg-accent text-[#10231d] hover:bg-[#8de2c2]",
        secondary:
          "border border-white/[0.1] bg-elevated text-foreground hover:border-white/[0.2] hover:bg-white/[0.06]",
        outline:
          "border border-white/[0.12] bg-transparent text-foreground hover:bg-white/[0.05]",
        ghost: "text-muted hover:bg-white/[0.05] hover:text-foreground",
        danger: "bg-danger text-[#101820] hover:bg-danger/90 focus-visible:outline-danger",
        "danger-outline":
          "border border-danger/35 bg-transparent text-danger hover:bg-danger/[0.08] focus-visible:outline-danger",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 rounded-md px-3 text-xs",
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
