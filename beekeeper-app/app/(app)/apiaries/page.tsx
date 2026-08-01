import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createApiary } from './actions'

export default async function ApiariesPage() {
  const supabase = await createClient()

  const { data: apiaries } = await supabase
    .from('apiaries')
    .select('*, hives(count)')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Apiaries</h1>
        <p className="text-stone-500 text-sm mt-1">The yards or locations where you keep hives</p>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-4">
        <h2 className="text-sm font-medium text-stone-700 mb-3">Add an apiary</h2>
        <form action={createApiary} className="flex flex-col sm:flex-row gap-3">
          <input
            name="name"
            required
            placeholder="e.g. Home Yard"
            className="flex-1 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
          />
          <input
            name="location"
            placeholder="Location (optional)"
            className="flex-1 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
          >
            Add apiary
          </button>
        </form>
      </div>

      {!apiaries || apiaries.length === 0 ? (
        <p className="text-sm text-stone-500 bg-white border border-stone-200 rounded-xl px-4 py-6 text-center">
          No apiaries yet. Add your first one above.
        </p>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
          {apiaries.map(apiary => (
            <Link
              key={apiary.id}
              href={`/apiaries/${apiary.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-stone-50 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-stone-900">{apiary.name}</p>
                {apiary.location && <p className="text-xs text-stone-500">{apiary.location}</p>}
              </div>
              <span className="text-xs text-stone-500">
                {apiary.hives[0]?.count ?? 0} hive{apiary.hives[0]?.count === 1 ? '' : 's'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
