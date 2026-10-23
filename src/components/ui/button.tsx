import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-[14px] font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none touch-target px-4",
  {
    variants: {
      variant: {
        default: "bg-accent text-white hover:bg-[#0071e3]",
        secondary:
          "bg-[#1c1c1e] text-fg hover:bg-[#2c2c2e] border border-separator",
        ghost: "bg-transparent text-fg hover:bg-bg-hover",
        danger: "bg-danger text-white hover:opacity-90",
        outline:
          "border border-separator bg-transparent text-fg hover:bg-bg-hover",
      },
      size: {
        default: "h-11",
        sm: "h-9 px-3 text-[13px]",
        icon: "h-11 w-11 p-0",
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
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
