import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate, isOverdue, isDueToday, daysSince } from '@/lib/utils'
import type { Hive, Task } from '@/types'

const STALE_INSPECTION_DAYS = 14

export default async function DashboardPage() {
  const supabase = await createClient()

  const [{ data: hives }, { data: tasks }, { data: recentInspections }] = await Promise.all([
    supabase.from('hives').select('*').eq('status', 'active').order('name'),
    supabase.from('tasks').select('*, hives(name, apiary_id)').eq('done', false).order('due_date', { ascending: true, nullsFirst: false }),
    supabase.from('inspections').select('hive_id, inspected_at').order('inspected_at', { ascending: false }),
  ])

  const lastInspectionByHive = new Map<string, string>()
  for (const insp of recentInspections ?? []) {
    if (!lastInspectionByHive.has(insp.hive_id)) {
      lastInspectionByHive.set(insp.hive_id, insp.inspected_at)
    }
  }

  const staleHives = (hives ?? []).filter((hive: Hive) => {
    const last = lastInspectionByHive.get(hive.id)
    if (!last) return true
    return daysSince(last) >= STALE_INSPECTION_DAYS
  })

  type TaskWithHive = Task & { hives: { name: string; apiary_id: string } | null }
  const allTasks = (tasks ?? []) as TaskWithHive[]
  const overdueTasks = allTasks.filter(t => isOverdue(t.due_date, t.done))
  const todayTasks = allTasks.filter(t => isDueToday(t.due_date, t.done))
  const upcomingTasks = allTasks
    .filter(t => !isOverdue(t.due_date, t.done) && !isDueToday(t.due_date, t.done))
    .slice(0, 5)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Dashboard</h1>
        <p className="text-stone-500 text-sm mt-1">
          {(hives ?? []).length} active hive{(hives ?? []).length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-sm text-stone-500">Overdue tasks</p>
          <p className="text-2xl font-semibold text-red-600 mt-1">{overdueTasks.length}</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-sm text-stone-500">Due today</p>
          <p className="text-2xl font-semibold text-amber-600 mt-1">{todayTasks.length}</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-sm text-stone-500">Hives needing inspection</p>
          <p className="text-2xl font-semibold text-stone-900 mt-1">{staleHives.length}</p>
        </div>
      </div>

      {staleHives.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-stone-700 mb-2">
            Not inspected in {STALE_INSPECTION_DAYS}+ days
          </h2>
          <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
            {staleHives.map((hive: Hive) => {
              const last = lastInspectionByHive.get(hive.id)
              return (
                <Link
                  key={hive.id}
                  href={`/hives/${hive.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-stone-50 transition-colors"
                >
                  <span className="text-sm font-medium text-stone-900">{hive.name}</span>
                  <span className="text-xs text-stone-500">
                    {last ? `Last inspected ${formatDate(last)}` : 'Never inspected'}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-stone-700">Tasks</h2>
        </div>
        {allTasks.length === 0 ? (
          <p className="text-sm text-stone-500 bg-white border border-stone-200 rounded-xl px-4 py-6 text-center">
            No open tasks. Add one from a hive page.
          </p>
        ) : (
          <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
            {[...overdueTasks, ...todayTasks, ...upcomingTasks].map(task => (
              <Link
                key={task.id}
                href={`/hives/${task.hive_id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-stone-50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-stone-900">{task.title}</p>
                  <p className="text-xs text-stone-500">{task.hives?.name ?? 'Hive'}</p>
                </div>
                <span
                  className={
                    isOverdue(task.due_date, task.done)
                      ? 'text-xs font-medium text-red-600'
                      : isDueToday(task.due_date, task.done)
                        ? 'text-xs font-medium text-amber-600'
                        : 'text-xs text-stone-500'
                  }
                >
                  {task.due_date ? formatDate(task.due_date) : 'No due date'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
