import { getCurrentUser } from '@/lib/currentUser'
import { getDocumentsOwnedBy, getDocumentsSharedWith } from '@/lib/db'
import Link from 'next/link'
import NewDocButton from '@/components/NewDocButton'
import FileUploadButton from '@/components/FileUploadButton'

export const dynamic = 'force-dynamic'

export default async function Home() {
  let user
  try {
    user = await getCurrentUser()
  } catch (err: any) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4">
        <p className="font-semibold text-red-900">Database connection failed.</p>
        <p className="mt-1 text-sm text-red-800">
          Confirm <code>DATABASE_URL</code> is set in <code>.env</code>, then run{' '}
          <code>npm run db:seed</code>.
        </p>
        <pre className="mt-2 text-xs text-red-700 whitespace-pre-wrap">{String(err?.message ?? err)}</pre>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="rounded border border-yellow-200 bg-yellow-50 p-4">
        <p className="font-semibold text-yellow-900">No users found.</p>
        <p className="mt-1 text-sm text-yellow-800">
          Run <code>npm run db:seed</code> to seed Alice, Bob, and Charlie.
        </p>
      </div>
    )
  }

  const owned = await getDocumentsOwnedBy(user.id)
  const shared = await getDocumentsSharedWith(user.id)

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your documents</h1>
        <div className="flex gap-2">
          <FileUploadButton />
          <NewDocButton />
        </div>
      </div>

      <section>
        <h2 className="text-sm font-semibold uppercase text-gray-500 tracking-wide">
          Owned by you ({owned.length})
        </h2>
        {owned.length === 0 ? (
          <p className="mt-2 text-gray-500">No documents yet. Click <em>New document</em> to start.</p>
        ) : (
          <ul className="mt-3 divide-y divide-gray-200 rounded border border-gray-200 bg-white">
            {owned.map((doc) => (
              <li key={doc.id}>
                <Link href={`/doc/${doc.id}`} className="block px-4 py-3 hover:bg-gray-50">
                  <div className="font-medium">{doc.title}</div>
                  <div className="text-xs text-gray-500">
                    Updated {new Date(doc.updatedAt).toLocaleString()}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase text-gray-500 tracking-wide">
          Shared with you ({shared.length})
        </h2>
        {shared.length === 0 ? (
          <p className="mt-2 text-gray-500">
            Nothing shared yet. Switch users via the top-right menu and share a doc.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-gray-200 rounded border border-gray-200 bg-white">
            {shared.map((doc) => (
              <li key={doc.id}>
                <Link href={`/doc/${doc.id}`} className="block px-4 py-3 hover:bg-gray-50">
                  <div className="font-medium">{doc.title}</div>
                  <div className="text-xs text-gray-500">
                    Owned by {doc.ownerName} • Updated {new Date(doc.updatedAt).toLocaleString()}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
