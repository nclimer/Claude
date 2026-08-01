import { differenceInDays, format, isPast, isToday, parseISO } from 'date-fns'

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy')
}

export function isOverdue(dueDate: string | null, done: boolean): boolean {
  if (!dueDate || done) return false
  const date = parseISO(dueDate)
  return isPast(date) && !isToday(date)
}

export function isDueToday(dueDate: string | null, done: boolean): boolean {
  if (!dueDate || done) return false
  return isToday(parseISO(dueDate))
}

export function daysSince(dateStr: string): number {
  return differenceInDays(new Date(), parseISO(dateStr))
}
