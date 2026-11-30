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
          "bg-white text-[#12131a] font-semibold shadow-md hover:bg-[#e6e6e6] active:scale-[0.98]",
        secondary:
          "border border-white/20 bg-[#292a34] text-white font-medium shadow-xs hover:bg-[#353744] hover:border-white/35 active:scale-[0.98]",
        outline:
          "border border-white/30 bg-white/[0.04] text-white font-medium shadow-xs hover:bg-white/[0.12] hover:border-white/50 active:scale-[0.98]",
        ghost:
          "text-foreground font-medium hover:bg-white/[0.1] hover:text-white",
        danger:
          "bg-red-600 text-white font-semibold shadow-md shadow-red-600/30 hover:bg-red-500 active:scale-[0.98]",
        "danger-outline":
          "border border-red-500/60 bg-red-500/10 text-red-300 font-medium hover:bg-red-500/20 hover:border-red-500 active:scale-[0.98]",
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
