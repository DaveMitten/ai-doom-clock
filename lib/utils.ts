import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { differenceInDays, isPast, formatDistanceToNow, format } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getDaysUntil(dateStr: string): number {
  return differenceInDays(new Date(dateStr), new Date())
}

export function isOverdue(dateStr: string): boolean {
  return isPast(new Date(dateStr))
}

export function formatDeadlineLabel(dateStr: string): string {
  const date = new Date(dateStr)
  if (isPast(date)) {
    return `${Math.abs(differenceInDays(date, new Date()))} days overdue`
  }
  return formatDistanceToNow(date, { addSuffix: true })
}

export function formatDeadlineDate(dateStr: string): string {
  return format(new Date(dateStr), 'MMM d, yyyy')
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}
