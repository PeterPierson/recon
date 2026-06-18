import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center border text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-[#ff7a45]/50 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        // Primary CTA: accent outline — matches v5 style
        default:
          "border-[#ff7a45] text-[#ff7a45] hover:bg-[rgba(255,122,69,0.08)]",
        // Subtle: dim border, secondary text
        outline:
          "border-[#2e2e2e] text-[#c8c8c8] hover:text-[#f5f5f5] hover:border-[#f5f5f5]",
        ghost:
          "border-transparent text-[#c8c8c8] hover:text-[#f5f5f5]",
        destructive:
          "border-[#ff6b6b] text-[#ff6b6b] hover:bg-[rgba(255,107,107,0.08)]",
        link: "border-transparent text-[#ff7a45] underline-offset-4 hover:underline",
      },
      size: {
        default: "gap-2 px-4 py-2",
        sm: "gap-1.5 px-3 py-1.5 text-xs",
        lg: "gap-2 px-6 py-3",
        icon: "size-8 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
