'use client'

import type { HiveStatus } from '@/types'

const STATUSES: HiveStatus[] = ['active', 'swarmed', 'dead', 'combined', 'sold']

export default function HiveStatusSelect({
  action,
  defaultValue,
}: {
  action: (formData: FormData) => void
  defaultValue: HiveStatus
}) {
  return (
    <form action={action} className="mt-3 flex items-center gap-2">
      <label className="text-xs text-stone-500">Status</label>
      <select
        name="status"
        defaultValue={defaultValue}
        onChange={e => e.currentTarget.form?.requestSubmit()}
        className="bg-white border border-stone-300 rounded-lg px-2 py-1 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
      >
        {STATUSES.map(s => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </form>
  )
}
