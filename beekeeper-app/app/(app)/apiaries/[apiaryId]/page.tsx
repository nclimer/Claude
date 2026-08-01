import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import StatusBadge from '@/components/StatusBadge'
import { createHive } from './actions'

export default async function ApiaryPage({
  params,
}: {
  params: Promise<{ apiaryId: string }>
}) {
  const { apiaryId } = await params
  const supabase = await createClient()

  const [{ data: apiary }, { data: hives }] = await Promise.all([
    supabase.from('apiaries').select('*').eq('id', apiaryId).single(),
    supabase.from('hives').select('*').eq('apiary_id', apiaryId).order('created_at', { ascending: false }),
  ])

  if (!apiary) notFound()

  const createHiveForApiary = createHive.bind(null, apiaryId)

  return (
    <div className="space-y-8">
      <div>
        <Link href="/apiaries" className="text-sm text-stone-500 hover:text-stone-800">
          ← Apiaries
        </Link>
        <h1 className="text-2xl font-semibold text-stone-900 mt-2">{apiary.name}</h1>
        {apiary.location && <p className="text-stone-500 text-sm mt-1">{apiary.location}</p>}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-4">
        <h2 className="text-sm font-medium text-stone-700 mb-3">Add a hive</h2>
        <form action={createHiveForApiary} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            name="name"
            required
            placeholder="Hive name"
            className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
          />
          <input
            name="queen_color"
            placeholder="Queen marking color"
            className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
          />
          <input
            name="queen_year"
            type="number"
            placeholder="Queen year"
            className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
          />
          <div className="flex gap-3">
            <input
              name="source"
              placeholder="Source (nuc, package…)"
              className="flex-1 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              Add
            </button>
          </div>
        </form>
      </div>

      {!hives || hives.length === 0 ? (
        <p className="text-sm text-stone-500 bg-white border border-stone-200 rounded-xl px-4 py-6 text-center">
          No hives in this apiary yet.
        </p>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
          {hives.map(hive => (
            <Link
              key={hive.id}
              href={`/hives/${hive.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-stone-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-stone-900">{hive.name}</span>
                {hive.queen_color && (
                  <span className="text-xs text-stone-500">Queen: {hive.queen_color} {hive.queen_year ?? ''}</span>
                )}
              </div>
              <StatusBadge status={hive.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
