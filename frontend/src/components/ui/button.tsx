import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"
import { Icon, type IconName } from "./icon"

/*
 * shadcn Button, adapted for the POS ("Warm Ledger", design/redesign.md):
 *  - Touch sizes: default 56px, never below 40px (manager screens only). Every button pairs an icon with words.
 *  - `go` is the ONE main action on a screen (Send / Pay / Finish): solid brand colour with a soft press edge.
 *  - `outline` (the default) is calm: white card, thin outline. `quiet` is for small extra actions.
 *  - Red is only for removing or cancelling (`danger`, `dangerOutline`).
 *  - shadcn's own variant names (default, destructive, ghost, …) still work for components added with `shadcn add`.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-bold whitespace-nowrap transition-[transform,background-color,box-shadow,color] duration-100 outline-none select-none focus-visible:ring-4 focus-visible:ring-info/35 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // POS names
        go: "bg-go text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),var(--shadow-soft)] hover:bg-go-dark active:shadow-[inset_0_-1px_0_rgb(0_0_0/0.18)]",
        danger: "bg-danger text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] active:brightness-95",
        dangerOutline: "border-[1.5px] border-danger/60 bg-card text-danger hover:bg-danger-tint active:bg-danger-tint",
        quiet: "bg-line/60 text-ink hover:bg-line active:bg-line",
        // shadcn names (mapped to the same palette)
        default: "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),var(--shadow-soft)] hover:bg-go-dark",
        outline: "border-[1.5px] border-edge/70 bg-card text-ink shadow-(--shadow-soft) hover:border-edge hover:bg-paper active:bg-paper aria-expanded:bg-paper",
        secondary: "bg-secondary text-secondary-foreground hover:bg-muted aria-expanded:bg-muted",
        ghost: "hover:bg-line/60 hover:text-foreground aria-expanded:bg-line/60 aria-expanded:text-foreground",
        destructive: "bg-destructive text-white active:brightness-95 focus-visible:ring-destructive/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // 56px: every main button on the floor
        default: "min-h-14 gap-2.5 rounded-xl px-5 text-lg [&_svg:not([class*='size-'])]:size-6",
        lg: "min-h-16 gap-3 rounded-2xl px-6 text-xl [&_svg:not([class*='size-'])]:size-7",
        sm: "min-h-12 gap-2 rounded-xl px-4 text-base [&_svg:not([class*='size-'])]:size-5",
        // Small extra actions and manager screens
        xs: "min-h-10 gap-1.5 rounded-lg px-3 text-[0.95rem] [&_svg:not([class*='size-'])]:size-[18px]",
        icon: "size-14 rounded-xl [&_svg:not([class*='size-'])]:size-6",
        "icon-lg": "size-16 rounded-2xl [&_svg:not([class*='size-'])]:size-7",
        "icon-sm": "size-12 rounded-xl [&_svg:not([class*='size-'])]:size-5",
        "icon-xs": "size-10 rounded-lg [&_svg:not([class*='size-'])]:size-[18px]",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** POS icon shown before the label. Always pair an icon with text. */
    icon?: IconName
    /** Optional second line under the label, e.g. English under Urdu. */
    hint?: React.ReactNode
  }

function Button({
  className,
  variant = "outline",
  size = "default",
  asChild = false,
  icon,
  hint,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }))

  // asChild: the child (e.g. <Link>) becomes the button, so it must stay a single element.
  if (asChild) {
    return (
      <Slot.Root data-slot="button" data-variant={variant} data-size={size} className={classes} {...props}>
        {children}
      </Slot.Root>
    )
  }

  return (
    <button data-slot="button" data-variant={variant} data-size={size} type={type} className={classes} {...props}>
      {icon && <Icon name={icon} size={24} />}
      {hint ? (
        <span className="flex flex-col items-start leading-tight">
          {children}
          <span className="text-sm font-medium opacity-80">{hint}</span>
        </span>
      ) : (
        children
      )}
    </button>
  )
}

export { Button, buttonVariants }
