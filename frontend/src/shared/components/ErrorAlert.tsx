import type { ReactNode } from 'react'

interface ErrorAlertProps {
  children: ReactNode
  details?: string[]
  className?: string
}

export function ErrorAlert({ children, details, className }: ErrorAlertProps) {
  const classes = [
    'rounded-base border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div role="alert" className={classes}>
      <div>{children}</div>
      {details && details.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
