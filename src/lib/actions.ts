'use server'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

export async function setCurrentUserCookie(userId: string) {
  cookies().set('currentUserId', userId, {
    httpOnly: false,
    path: '/',
    maxAge: 60 * 60 * 24 * 30
  })
  revalidatePath('/', 'layout')
}
