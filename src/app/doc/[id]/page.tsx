import { getCurrentUser } from '@/lib/currentUser'
import { getDocumentWithShares, getAllUsers } from '@/lib/db'
import { canRead, isOwner } from '@/lib/permissions'
import { notFound, redirect } from 'next/navigation'
import EditorClient from './EditorClient'

export const dynamic = 'force-dynamic'

export default async function DocPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) redirect('/')

  const doc = await getDocumentWithShares(params.id)
  if (!doc) notFound()

  const access = { ownerId: doc.ownerId, shares: doc.shares.map((s) => ({ userId: s.userId })) }
  if (!canRead(access, user.id)) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-900">Access denied</h2>
        <p className="mt-1 text-sm text-red-800">
          You don&apos;t have access to this document. Ask {doc.ownerName} to share it with you.
        </p>
      </div>
    )
  }

  const allUsers = await getAllUsers()

  return (
    <EditorClient
      docId={doc.id}
      initialTitle={doc.title}
      initialContent={doc.content}
      ownerName={doc.ownerName}
      ownerId={doc.ownerId}
      isOwner={isOwner(access, user.id)}
      currentUserId={user.id}
      allUsers={allUsers}
      shares={doc.shares.map((s) => ({ id: s.id, user: { id: s.userId, name: s.userName } }))}
    />
  )
}
