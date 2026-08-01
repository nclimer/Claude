import Link from 'next/link'
import SignOutButton from './SignOutButton'

export default function NavBar({ email }: { email: string | undefined }) {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-stone-900">
            <span className="text-lg">🐝</span>
            <span className="tracking-tight">Hive Log</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-4 text-sm">
            <Link href="/dashboard" className="text-stone-600 hover:text-stone-900 transition-colors">
              Dashboard
            </Link>
            <Link href="/apiaries" className="text-stone-600 hover:text-stone-900 transition-colors">
              Apiaries
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          {email && <span className="hidden sm:inline text-sm text-stone-500">{email}</span>}
          <SignOutButton />
        </div>
      </div>
    </header>
  )
}
