import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/currentUser'
import { getDocumentsOwnedBy, getDocumentsSharedWith, createDocument } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const owned = await getDocumentsOwnedBy(user.id)
  const shared = await getDocumentsSharedWith(user.id)
  return NextResponse.json({ owned, shared })
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  let title: string | undefined
  try {
    const body = await req.json()
    if (body && typeof body.title === 'string' && body.title.trim()) {
      title = body.title.trim().slice(0, 200)
    }
  } catch {
    // empty body is fine — defaults will apply
  }

  const doc = await createDocument({ ownerId: user.id, title })
  return NextResponse.json(doc, { status: 201 })
}
