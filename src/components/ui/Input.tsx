import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, Props>(
  ({ label, error, hint, startIcon, endIcon, className, id, ...props }, ref) => {
    const inputId = id ?? label?.replace(/\s/g, '-').toLowerCase()
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-fg">
            {label}
            {props.required && <span className="text-danger mr-1">*</span>}
          </label>
        )}
        <div className="relative">
          {startIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
              {startIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-9 border rounded-lg text-sm transition-all',
              'bg-surface',
              'text-fg',
              'placeholder:text-muted',
              'focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent',
              'disabled:bg-surface-2 disabled:text-muted disabled:cursor-not-allowed',
              startIcon ? 'pr-9 pl-3' : 'px-3',
              endIcon   ? 'pl-9'      : '',
              error
                ? 'border-danger focus:ring-danger focus:border-danger'
                : 'border-line',
              className,
            )}
            {...props}
          />
          {endIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
              {endIcon}
            </span>
          )}
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
        {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
