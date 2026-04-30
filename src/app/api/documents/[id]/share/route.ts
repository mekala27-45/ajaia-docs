import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/currentUser'
import { getDocumentForPermissionCheck, getUserById, addShare, removeShare } from '@/lib/db'
import { isOwner } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const access = await getDocumentForPermissionCheck(params.id)
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!isOwner(access, user.id)) {
    return NextResponse.json({ error: 'only owner can share' }, { status: 403 })
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 })
  }
  if (typeof body.userId !== 'string') {
    return NextResponse.json({ error: 'userId required' }, { status: 400 })
  }
  if (body.userId === access.ownerId) {
    return NextResponse.json({ error: 'cannot share with the owner' }, { status: 400 })
  }

  const target = await getUserById(body.userId)
  if (!target) return NextResponse.json({ error: 'user not found' }, { status: 404 })

  const share = await addShare(params.id, body.userId)
  if (!share) return NextResponse.json({ error: 'share failed' }, { status: 500 })

  return NextResponse.json(
    { id: share.id, user: { id: share.userId, name: share.userName } },
    { status: 201 }
  )
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const access = await getDocumentForPermissionCheck(params.id)
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!isOwner(access, user.id)) {
    return NextResponse.json({ error: 'only owner can revoke shares' }, { status: 403 })
  }

  const url = new URL(req.url)
  const shareId = url.searchParams.get('shareId')
  if (!shareId) return NextResponse.json({ error: 'shareId required' }, { status: 400 })

  await removeShare(shareId)
  return NextResponse.json({ ok: true })
}
