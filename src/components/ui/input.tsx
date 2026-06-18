import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 border border-[#222222] bg-transparent px-3 py-2 text-sm text-[#f5f5f5] transition-colors outline-none placeholder:text-[#6e6e6e] focus-visible:border-[#ff7a45] focus-visible:ring-2 focus-visible:ring-[#ff7a45]/20 disabled:pointer-events-none disabled:opacity-40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
