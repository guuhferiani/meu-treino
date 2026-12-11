import * as React from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive' | 'success'
}

export function Alert({ className, variant = 'default', children, ...props }: AlertProps) {
  const styles = {
    default: 'border-slate-700 bg-slate-800/70 text-slate-200',
    destructive: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
    success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  }[variant]

  const Icon =
    variant === 'destructive'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : Info

  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 rounded-xl border p-4 text-sm', styles, className)}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1 space-y-1">{children}</div>
    </div>
  )
}
