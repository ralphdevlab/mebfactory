import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

// 'light' / 'outline-light' are for use on top of photos.
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'light' | 'outline-light'
type ButtonSize = 'md' | 'lg'

interface StyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-charcoal active:bg-black',
  secondary: 'border border-ink/80 bg-surface text-ink hover:bg-ink hover:text-white',
  ghost: 'bg-transparent text-ink underline-offset-4 hover:underline',
  light: 'bg-white text-ink hover:bg-hero',
  'outline-light': 'border border-white/70 bg-transparent text-white hover:bg-white/10',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-6 text-[13px]',
  lg: 'min-h-[52px] px-8 text-[14px]',
}

function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleProps = {}): string {
  return [
    'inline-flex items-center justify-center gap-2 rounded-md font-medium uppercase tracking-[0.08em]',
    // Shrinks slightly on press so the tap feels acknowledged.
    'transition-[color,background-color,border-color,transform] duration-150 ease-snappy',
    'active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? 'w-full' : '',
  ].join(' ')
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleProps {}

export default function Button({ variant, size, fullWidth, className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClasses({ variant, size, fullWidth })} ${className}`} {...props} />
}

// A router link styled as a button. Use this instead of wrapping <Button> in
// <Link>, which nests a button inside a link (invalid HTML, and screen
// readers announce it twice).
export function LinkButton({ variant, size, fullWidth, className = '', ...props }: LinkProps & StyleProps) {
  return <Link className={`${buttonClasses({ variant, size, fullWidth })} ${className}`} {...props} />
}
