import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger'
type ButtonSize = 'xs' | 'sm' | 'md'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const BASE_CLASSES =
  'inline-flex items-center justify-center rounded-xl border-2 font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-accent-lip bg-accent text-white shadow-[0_3px_0_var(--color-accent-lip)] hover:not-disabled:-translate-y-0.5 hover:not-disabled:bg-accent-hover active:not-disabled:translate-y-0.5 active:not-disabled:shadow-[0_1px_0_var(--color-accent-lip)]',
  secondary:
    'border-border bg-surface text-text shadow-[0_3px_0_var(--color-border-lip)] hover:not-disabled:-translate-y-0.5 hover:not-disabled:border-accent hover:not-disabled:text-accent active:not-disabled:translate-y-0.5 active:not-disabled:shadow-[0_1px_0_var(--color-border-lip)]',
  danger:
    'border-danger bg-danger-bg text-danger hover:not-disabled:bg-danger hover:not-disabled:text-white',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1 text-xs',
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  const classes = [
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <button type={type} className={classes} {...props} />
}
