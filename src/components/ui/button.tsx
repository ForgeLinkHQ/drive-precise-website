import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Navy is the action. `accent` is kept as a name for the places that pass it,
 * and now means the same navy: the old bright blue was the loudest thing on
 * every page it touched. `inverse` is the white button for the navy band.
 * `whatsapp` is an outline with the WhatsApp mark in its own green — instantly
 * recognisable without a slab of brand green fighting the palette.
 *
 * Sizes are floors, not fixed heights: `min-h` rather than `h`, so a label that
 * wraps on a narrow phone grows the button instead of overflowing it. The
 * smallest variant is still 44px tall, which is the touch-target minimum §49
 * asks for — there is deliberately no size below it.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium tracking-[0.005em] transition-[color,background-color,border-color,text-decoration-color] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-[#1b2c44]",
        accent: "bg-primary text-primary-foreground hover:bg-[#1b2c44]",
        inverse: "bg-white text-primary hover:bg-white/90",
        outline:
          "border border-border-strong bg-transparent text-foreground hover:border-primary/60 hover:bg-secondary/60",
        ghost: "hover:bg-secondary",
        link: "text-accent underline underline-offset-4 decoration-accent/30 hover:decoration-accent",
        whatsapp:
          "border border-border-strong bg-background text-foreground hover:border-primary/60 hover:bg-secondary/60 [&_svg]:text-[#1a9e4b]",
        "whatsapp-deep":
          "border border-[var(--color-deep-rule)] bg-transparent text-deep-foreground hover:border-white/40 hover:bg-white/5 [&_svg]:text-[#4fd18a]",
      },
      size: {
        sm: "min-h-11 px-4 py-2",
        md: "min-h-12 px-6 py-3",
        lg: "min-h-14 px-7 py-4 text-[15px]",
        icon: "min-h-11 min-w-11",
      },
      block: {
        true: "w-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
