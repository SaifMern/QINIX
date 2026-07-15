import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-qinix focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-warning/45 focus-visible:ring-offset-0 active:translate-y-px disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-[0_8px_24px_-16px_rgba(5,93,81,0.55)] hover:-translate-y-px hover:bg-[#014330] hover:shadow-[0_16px_36px_-18px_rgba(5,93,81,0.62)]",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:-translate-y-px hover:bg-destructive/90",
        outline: "border border-foreground/15 bg-background text-foreground hover:-translate-y-px hover:border-warning/70 hover:bg-background hover:shadow-sm",
        secondary: "border border-border bg-secondary text-secondary-foreground hover:-translate-y-px hover:border-warning/45 hover:bg-background",
        ghost: "bg-transparent text-foreground hover:text-warning",
        link: "h-auto rounded-none p-0 text-primary underline-offset-4 hover:text-warning hover:underline",
        accent: "bg-accent text-accent-foreground shadow-[0_10px_28px_-18px_rgba(32,148,110,0.6)] hover:-translate-y-px hover:bg-primary hover:shadow-[0_18px_38px_-20px_rgba(5,93,81,0.65)]",
        hero: "bg-primary text-primary-foreground font-semibold shadow-[0_12px_34px_-16px_rgba(5,93,81,0.68)] hover:-translate-y-px hover:bg-[#014330] hover:shadow-[0_22px_46px_-20px_rgba(5,93,81,0.72)]",
        "hero-outline": "border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl hover:-translate-y-px hover:border-warning/70 hover:bg-white/[0.08]",
        premium: "bg-warning text-foreground font-semibold shadow-[0_10px_30px_-12px_rgba(251,191,36,0.55)] hover:-translate-y-px hover:bg-[#E6A80F]",
        glass: "border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl hover:-translate-y-px hover:border-warning/70 hover:bg-white/[0.08]",
        "premium-glass": "border border-warning/55 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_40px_-12px_rgba(251,191,36,0.25)] backdrop-blur-2xl hover:-translate-y-px hover:border-warning",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3 text-xs",
        lg: "h-12 px-8 text-base",
        xl: "h-14 px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
