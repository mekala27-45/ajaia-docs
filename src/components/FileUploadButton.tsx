'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function FileUploadButton() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('File too large (max 2 MB).')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Upload failed')
      }
      const doc = await res.json()
      router.push(`/doc/${doc.id}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="relative">
      <input ref={inputRef} type="file" accept=".txt,.md" onChange={handleFile} className="hidden" />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
        title="Upload a .txt or .md file as a new document (max 2 MB)"
      >
        {busy ? 'Uploading…' : 'Upload .txt / .md'}
      </button>
      {error && <div className="absolute mt-1 text-xs text-red-600">{error}</div>}
    </div>
  )
}
