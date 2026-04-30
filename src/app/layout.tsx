import './globals.css'
import { getCurrentUser } from '@/lib/currentUser'
import { getAllUsers } from '@/lib/db'
import UserSwitcher from '@/components/UserSwitcher'
import Link from 'next/link'

export const metadata = {
  title: 'Ajaia Docs',
  description: 'Lightweight collaborative document editor — Ajaia assessment build'
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let currentUser = null
  let allUsers: { id: string; name: string; email: string }[] = []
  try {
    currentUser = await getCurrentUser()
    allUsers = await getAllUsers()
  } catch {
    // DB not configured yet — render shell so setup error message can show
  }

  return (
    <html lang="en">
      <body>
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="text-lg font-semibold text-gray-900">
              Ajaia Docs
            </Link>
            <UserSwitcher users={allUsers} currentUserId={currentUser?.id ?? null} />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      </body>
    </html>
  )
}
