import { cn } from '@/lib/utils'
import type { HiveStatus } from '@/types'

const STYLES: Record<HiveStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  dead: 'bg-stone-200 text-stone-600',
  swarmed: 'bg-orange-100 text-orange-800',
  sold: 'bg-blue-100 text-blue-800',
  combined: 'bg-purple-100 text-purple-800',
}

export default function StatusBadge({ status }: { status: HiveStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize', STYLES[status])}>
      {status}
    </span>
  )
}
