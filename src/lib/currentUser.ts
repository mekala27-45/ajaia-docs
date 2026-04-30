import { cookies } from 'next/headers'
import { getUserById, getFirstUser } from './db'

export async function getCurrentUser() {
  const cookieStore = cookies()
  const userId = cookieStore.get('currentUserId')?.value

  if (userId) {
    const user = await getUserById(userId)
    if (user) return user
  }

  // Fallback: first seeded user (lets the app work on first load before any cookie is set)
  return getFirstUser()
}
