import type { ButtonHTMLAttributes } from 'react'
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { secondary?: boolean }
export function Button({
  secondary = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`button ${secondary ? 'button-secondary' : ''} ${className}`.trim()}
      {...props}
    />
  )
}
