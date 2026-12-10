import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"
import { Icon, type IconName } from "./icon"

/*
 * shadcn Button, adapted for the POS (design rules in /design):
 *  - Sizes are touch sizes: the default is 64px tall (rule #2), and nothing is smaller than 40px.
 *  - `go` is the ONE main action on a screen (Send / Pay / Finish): green with a pressable edge.
 *  - Red is only for removing or cancelling things (`danger`, `dangerOutline`).
 *  - With no variant a button is `outline` (calm). Ask for `go` on purpose, once per screen.
 *  - shadcn's own variant names (default, destructive, ghost, …) still work, so components
 *    added later with `shadcn add` (dialogs and others) keep working and follow the same colours.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-extrabold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // POS names
        go: "bg-go text-white shadow-[0_4px_0_var(--color-go-dark)] active:translate-y-0.5 active:shadow-none",
        danger: "bg-danger text-white active:brightness-90",
        dangerOutline: "border-2 border-danger bg-card text-danger active:bg-danger-tint",
        // shadcn names (mapped to the same palette)
        default: "bg-primary text-primary-foreground shadow-[0_4px_0_var(--color-go-dark)] active:translate-y-0.5 active:shadow-none",
        outline: "border-2 border-edge bg-card text-ink hover:bg-paper active:bg-paper aria-expanded:bg-paper",
        secondary: "bg-secondary text-secondary-foreground hover:bg-muted aria-expanded:bg-muted",
        ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive: "bg-destructive text-white active:brightness-90 focus-visible:ring-destructive/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // 64px: every main button on the floor
        default: "min-h-16 gap-3 rounded-2xl px-5 text-xl [&_svg:not([class*='size-'])]:size-7",
        lg: "min-h-20 gap-3 rounded-2xl px-6 text-2xl [&_svg:not([class*='size-'])]:size-8",
        sm: "min-h-12 gap-2 rounded-xl px-4 text-lg [&_svg:not([class*='size-'])]:size-6",
        // Manager / back-office screens only
        xs: "min-h-10 gap-1.5 rounded-lg px-3 text-base [&_svg:not([class*='size-'])]:size-5",
        icon: "size-16 rounded-2xl [&_svg:not([class*='size-'])]:size-7",
        "icon-lg": "size-20 rounded-2xl [&_svg:not([class*='size-'])]:size-8",
        "icon-sm": "size-12 rounded-xl [&_svg:not([class*='size-'])]:size-6",
        "icon-xs": "size-10 rounded-lg [&_svg:not([class*='size-'])]:size-5",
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
      {icon && <Icon name={icon} size={28} />}
      {hint ? (
        <span className="flex flex-col items-start leading-tight">
          {children}
          <span className="text-sm font-semibold opacity-80">{hint}</span>
        </span>
      ) : (
        children
      )}
    </button>
  )
}

export { Button, buttonVariants }
