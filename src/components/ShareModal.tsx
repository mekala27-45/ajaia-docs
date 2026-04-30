'use client'
import { useState } from 'react'

type UserOpt = { id: string; name: string; email: string }
type ShareInfo = { id: string; user: { id: string; name: string } }

export default function ShareModal(props: {
  docId: string
  allUsers: UserOpt[]
  ownerId: string
  existingShares: ShareInfo[]
  onClose: () => void
}) {
  const [shares, setShares] = useState(props.existingShares)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const candidateUsers = props.allUsers.filter(
    (u) => u.id !== props.ownerId && !shares.some((s) => s.user.id === u.id)
  )

  async function addShare(userId: string) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/documents/${props.docId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to share')
      }
      const newShare = await res.json()
      setShares([...shares, { id: newShare.id, user: { id: newShare.user.id, name: newShare.user.name } }])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeShare(shareId: string) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/documents/${props.docId}/share?shareId=${shareId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to remove share')
      setShares(shares.filter((s) => s.id !== shareId))
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onClick={props.onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold">Share document</h3>
        <p className="text-xs text-gray-500 mt-1">
          Anyone you share with can view and edit. Only the owner can revoke access.
        </p>

        {error && (
          <div className="mt-3 rounded bg-red-50 border border-red-200 p-2 text-sm text-red-700">{error}</div>
        )}

        <div className="mt-4">
          <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">People with access</h4>
          {shares.length === 0 ? (
            <p className="text-sm text-gray-500">Only you (owner)</p>
          ) : (
            <ul className="space-y-2">
              {shares.map((s) => (
                <li key={s.id} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2">
                  <span className="text-sm">{s.user.name}</span>
                  <button
                    onClick={() => removeShare(s.id)}
                    disabled={busy}
                    className="text-xs text-red-600 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {candidateUsers.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">Add people</h4>
            <ul className="space-y-2">
              {candidateUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2">
                  <span className="text-sm">
                    {u.name} <span className="text-xs text-gray-500">{u.email}</span>
                  </span>
                  <button
                    onClick={() => addShare(u.id)}
                    disabled={busy}
                    className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                  >
                    Share
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={props.onClose}
            className="px-3 py-1.5 text-sm rounded border border-gray-300 hover:bg-gray-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
