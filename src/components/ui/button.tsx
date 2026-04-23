import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 overflow-visible min-w-fit touch-manipulation break-words whitespace-normal text-center active:scale-95 hover:shadow-md",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 sm:h-10 md:h-10 lg:h-10 px-3 sm:px-4 md:px-4 lg:px-4 py-2 sm:py-2 md:py-2.5 lg:py-2.5 min-h-[44px] min-w-[44px] text-sm sm:text-sm md:text-sm lg:text-base",
        sm: "h-9 sm:h-9 md:h-9 lg:h-9 rounded-md px-2.5 sm:px-3 md:px-3 lg:px-3 py-1.5 sm:py-2 md:py-2 lg:py-2 min-h-[44px] min-w-[44px] text-xs sm:text-sm md:text-sm lg:text-sm",
        lg: "h-11 sm:h-12 md:h-12 lg:h-12 rounded-md px-4 sm:px-6 md:px-8 lg:px-8 py-2.5 sm:py-3 md:py-3 lg:py-3 min-h-[48px] sm:min-h-[48px] md:min-h-[52px] lg:min-h-[52px] min-w-[48px] text-sm sm:text-base md:text-base lg:text-base",
        icon: "h-10 w-10 sm:h-10 sm:w-10 md:h-10 md:w-10 lg:h-10 lg:w-10 min-h-[44px] min-w-[44px] sm:min-h-[44px] sm:min-w-[44px] md:min-h-[44px] md:min-w-[44px] lg:min-h-[44px] lg:min-w-[44px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', asChild, disabled, onClick, ...props }, ref) => {
    // Remove asChild from props to prevent it from being passed to DOM
    if (asChild) {
      // If asChild is true, we'd need Slot from Radix UI, but for now just ignore it
      console.warn('asChild prop is not fully implemented in Button component');
    }

    // Ensure onClick is always a function (even if undefined, use no-op)
    const handleClick = React.useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (onClick) {
        onClick(e);
      }
    }, [disabled, onClick]);

    return (
      <button
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled}
        onClick={handleClick}
        aria-disabled={disabled}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

