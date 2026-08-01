import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import StatusBadge from '@/components/StatusBadge'
import { formatDate, isOverdue, isDueToday, cn } from '@/lib/utils'
import { addInspection, addTask, toggleTask, updateHiveStatus } from './actions'
import type { HiveStatus } from '@/types'

const STATUSES: HiveStatus[] = ['active', 'swarmed', 'dead', 'combined', 'sold']

export default async function HivePage({
  params,
}: {
  params: Promise<{ hiveId: string }>
}) {
  const { hiveId } = await params
  const supabase = await createClient()

  const [{ data: hive }, { data: tasks }, { data: inspections }] = await Promise.all([
    supabase.from('hives').select('*, apiaries(id, name)').eq('id', hiveId).single(),
    supabase.from('tasks').select('*').eq('hive_id', hiveId).order('done').order('due_date', { ascending: true, nullsFirst: false }),
    supabase.from('inspections').select('*').eq('hive_id', hiveId).order('inspected_at', { ascending: false }),
  ])

  if (!hive) notFound()

  const addInspectionForHive = addInspection.bind(null, hiveId)
  const addTaskForHive = addTask.bind(null, hiveId)
  const updateStatusForHive = updateHiveStatus.bind(null, hiveId)

  const openTasks = (tasks ?? []).filter(t => !t.done)
  const doneTasks = (tasks ?? []).filter(t => t.done)

  return (
    <div className="space-y-8">
      <div>
        <Link href={`/apiaries/${hive.apiaries.id}`} className="text-sm text-stone-500 hover:text-stone-800">
          ← {hive.apiaries.name}
        </Link>
        <div className="flex flex-wrap items-center gap-3 mt-2">
          <h1 className="text-2xl font-semibold text-stone-900">{hive.name}</h1>
          <StatusBadge status={hive.status} />
        </div>
        {hive.queen_color && (
          <p className="text-stone-500 text-sm mt-1">
            Queen: {hive.queen_color} {hive.queen_year ?? ''} {hive.source ? `· ${hive.source}` : ''}
          </p>
        )}
        <form action={updateStatusForHive} className="mt-3 flex items-center gap-2">
          <label className="text-xs text-stone-500">Status</label>
          <select
            name="status"
            defaultValue={hive.status}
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
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-sm font-medium text-stone-700">Tasks</h2>

          <div className="bg-white border border-stone-200 rounded-xl p-4">
            <form action={addTaskForHive} className="space-y-2">
              <input
                name="title"
                required
                placeholder="Task, e.g. Mite treatment"
                className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <select
                  name="task_type"
                  className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
                >
                  <option value="treatment">Treatment</option>
                  <option value="feeding">Feeding</option>
                  <option value="inspection">Inspection</option>
                  <option value="equipment">Equipment</option>
                  <option value="other">Other</option>
                </select>
                <input
                  name="due_date"
                  type="date"
                  className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="ml-auto bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>
            </form>
          </div>

          {openTasks.length === 0 ? (
            <p className="text-sm text-stone-500 text-center py-4">No open tasks.</p>
          ) : (
            <ul className="space-y-2">
              {openTasks.map(task => {
                const toggle = toggleTask.bind(null, hiveId, task.id, true)
                return (
                  <li
                    key={task.id}
                    className="bg-white border border-stone-200 rounded-lg px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <form action={toggle}>
                      <button
                        type="submit"
                        aria-label="Mark done"
                        className="w-5 h-5 rounded border border-stone-300 hover:border-amber-500 transition-colors"
                      />
                    </form>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-stone-900">{task.title}</p>
                      <p className="text-xs text-stone-500 capitalize">{task.task_type}</p>
                    </div>
                    {task.due_date && (
                      <span
                        className={cn(
                          'text-xs whitespace-nowrap',
                          isOverdue(task.due_date, task.done)
                            ? 'text-red-600 font-medium'
                            : isDueToday(task.due_date, task.done)
                              ? 'text-amber-600 font-medium'
                              : 'text-stone-500'
                        )}
                      >
                        {formatDate(task.due_date)}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {doneTasks.length > 0 && (
            <details className="text-sm text-stone-500">
              <summary className="cursor-pointer">Completed ({doneTasks.length})</summary>
              <ul className="mt-2 space-y-1">
                {doneTasks.map(task => (
                  <li key={task.id} className="line-through text-stone-400">
                    {task.title}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-medium text-stone-700">Log an inspection</h2>
          <form action={addInspectionForHive} className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <input
              name="inspected_at"
              type="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
            />

            <div className="flex gap-4 text-sm text-stone-700">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" name="queen_seen" className="rounded border-stone-300" /> Queen seen
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" name="eggs_seen" className="rounded border-stone-300" /> Eggs seen
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select name="brood_pattern" defaultValue="" className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500">
                <option value="">Brood pattern</option>
                <option value="solid">Solid</option>
                <option value="spotty">Spotty</option>
                <option value="none">None</option>
              </select>
              <select name="temperament" defaultValue="" className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500">
                <option value="">Temperament</option>
                <option value="calm">Calm</option>
                <option value="normal">Normal</option>
                <option value="aggressive">Aggressive</option>
              </select>
              <select name="stores" defaultValue="" className="bg-stone-50 border border-stone-300 rounded-lg px-2 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-500">
                <option value="">Stores</option>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="full">Full</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                name="mite_count"
                type="number"
                min="0"
                placeholder="Mite count (per 300 bees)"
                className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
              />
              <input
                name="weather"
                placeholder="Weather"
                className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <input
              name="treatment"
              placeholder="Treatment applied (optional)"
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
            />

            <textarea
              name="notes"
              placeholder="Notes"
              rows={2}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
            />

            <button
              type="submit"
              className="w-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium py-2 rounded-lg transition-colors"
            >
              Save inspection
            </button>
          </form>

          <h2 className="text-sm font-medium text-stone-700 pt-2">History</h2>
          {!inspections || inspections.length === 0 ? (
            <p className="text-sm text-stone-500 text-center py-4">No inspections logged yet.</p>
          ) : (
            <ul className="space-y-2">
              {inspections.map(insp => (
                <li key={insp.id} className="bg-white border border-stone-200 rounded-lg px-3 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-stone-900">{formatDate(insp.inspected_at)}</span>
                    {insp.mite_count !== null && (
                      <span className="text-xs text-stone-500">{insp.mite_count} mites</span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {[
                      insp.queen_seen ? 'Queen seen' : null,
                      insp.eggs_seen ? 'Eggs seen' : null,
                      insp.brood_pattern ? `${insp.brood_pattern} brood` : null,
                      insp.temperament,
                      insp.stores ? `${insp.stores} stores` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {insp.notes && <p className="text-sm text-stone-700 mt-1">{insp.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
