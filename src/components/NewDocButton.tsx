'use client'
import { useTransition } from 'react'
import { useRouter } from 'next/navigation'

export default function NewDocButton() {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function create() {
    startTransition(async () => {
      const res = await fetch('/api/documents', { method: 'POST' })
      if (res.ok) {
        const doc = await res.json()
        router.push(`/doc/${doc.id}`)
      } else {
        alert('Could not create document. Check the dev console for details.')
      }
    })
  }

  return (
    <button
      onClick={create}
      disabled={pending}
      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
    >
      {pending ? 'Creating…' : 'New document'}
    </button>
  )
}
