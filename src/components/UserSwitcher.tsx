'use client'
import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setCurrentUserCookie } from '@/lib/actions'

type User = { id: string; name: string; email: string }

export default function UserSwitcher({
  users,
  currentUserId
}: {
  users: User[]
  currentUserId: string | null
}) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function handleChange(userId: string) {
    startTransition(async () => {
      await setCurrentUserCookie(userId)
      router.refresh()
    })
  }

  if (users.length === 0) {
    return <span className="text-xs text-red-600">DB not seeded — run npm run db:seed</span>
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">Acting as</span>
      <select
        value={currentUserId ?? ''}
        onChange={(e) => handleChange(e.target.value)}
        disabled={pending}
        className="text-sm border border-gray-300 rounded px-2 py-1 bg-white"
        aria-label="Switch user"
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </div>
  )
}
