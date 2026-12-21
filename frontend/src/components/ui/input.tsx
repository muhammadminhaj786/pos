import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border-[1.5px] border-edge/70 bg-card px-3.5 py-1 text-lg text-ink shadow-[inset_0_1px_2px_rgb(56_38_10/0.06)] transition-colors outline-none placeholder:text-ink-soft/70 focus-visible:border-go focus-visible:ring-4 focus-visible:ring-go/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
