import { startOfWeek, format, parseISO } from 'date-fns'

export function getCurrentWeekMonday(): string {
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 })
  return format(monday, 'yyyy-MM-dd')
}

export function formatWeek(dateStr: string): string {
  const date = parseISO(dateStr)
  return format(date, 'MMM d, yyyy')
}

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ')
}
