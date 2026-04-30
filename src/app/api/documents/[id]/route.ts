import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/currentUser'
import {
  getDocumentForPermissionCheck,
  getDocumentWithShares,
  updateDocument,
  deleteDocument
} from '@/lib/db'
import { canRead, canWrite, isOwner } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const access = await getDocumentForPermissionCheck(params.id)
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!canRead(access, user.id)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const doc = await getDocumentWithShares(params.id)
  return NextResponse.json(doc)
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const access = await getDocumentForPermissionCheck(params.id)
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!canWrite(access, user.id)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 })
  }

  const updates: { title?: string; content?: string } = {}
  if (typeof body.title === 'string') {
    const t = body.title.trim()
    if (t.length === 0 || t.length > 200) {
      return NextResponse.json({ error: 'title must be 1-200 chars' }, { status: 400 })
    }
    updates.title = t
  }
  if (typeof body.content === 'string') {
    if (body.content.length > 1_000_000) {
      return NextResponse.json({ error: 'content too large (1MB cap)' }, { status: 400 })
    }
    updates.content = body.content
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'nothing to update' }, { status: 400 })
  }

  const updated = await updateDocument(params.id, updates)
  return NextResponse.json(updated)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const access = await getDocumentForPermissionCheck(params.id)
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!isOwner(access, user.id)) {
    return NextResponse.json({ error: 'only owner can delete' }, { status: 403 })
  }

  await deleteDocument(params.id)
  return NextResponse.json({ ok: true })
}
