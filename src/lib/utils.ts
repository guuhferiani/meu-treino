import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('T')[0].split('-')
  if (!y || !m || !d) return dateStr
  return `${d}/${m}/${y}`
}

export function getTodayISO(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - offset).toISOString().split('T')[0]
}

export function getStartOfWeekISO(): string {
  const now = new Date()
  const day = now.getDay() // 0 (Dom) - 6 (Sab)
  const diff = now.getDate() - day
  const start = new Date(now.getFullYear(), now.getMonth(), diff)
  const offset = start.getTimezoneOffset() * 60000
  return new Date(start.getTime() - offset).toISOString().split('T')[0]
}
