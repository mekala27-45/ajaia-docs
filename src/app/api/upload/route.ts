import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/currentUser'
import { createDocument } from '@/lib/db'

export const dynamic = 'force-dynamic'

const MAX_BYTES = 2 * 1024 * 1024
const ALLOWED_EXT = ['.txt', '.md']

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Tiny, dependency-free Markdown subset → HTML. Covers headings, bold, italic,
// underline, bullet/ordered lists, paragraphs — aligned with the editor's nodes.
function markdownToHtml(md: string): string {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  let inUl = false
  let inOl = false

  function closeLists() {
    if (inUl) { out.push('</ul>'); inUl = false }
    if (inOl) { out.push('</ol>'); inOl = false }
  }

  function inline(s: string) {
    let x = escapeHtml(s)
    x = x.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    x = x.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    x = x.replace(/__(.+?)__/g, '<u>$1</u>')
    return x
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) { closeLists(); continue }

    let m
    if ((m = line.match(/^###\s+(.*)$/))) { closeLists(); out.push(`<h3>${inline(m[1])}</h3>`); continue }
    if ((m = line.match(/^##\s+(.*)$/)))  { closeLists(); out.push(`<h2>${inline(m[1])}</h2>`); continue }
    if ((m = line.match(/^#\s+(.*)$/)))   { closeLists(); out.push(`<h1>${inline(m[1])}</h1>`); continue }

    if ((m = line.match(/^[-*]\s+(.*)$/))) {
      if (inOl) { out.push('</ol>'); inOl = false }
      if (!inUl) { out.push('<ul>'); inUl = true }
      out.push(`<li>${inline(m[1])}</li>`)
      continue
    }
    if ((m = line.match(/^\d+\.\s+(.*)$/))) {
      if (inUl) { out.push('</ul>'); inUl = false }
      if (!inOl) { out.push('<ol>'); inOl = true }
      out.push(`<li>${inline(m[1])}</li>`)
      continue
    }

    closeLists()
    out.push(`<p>${inline(line)}</p>`)
  }
  closeLists()
  return out.join('\n')
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'no current user' }, { status: 401 })

  const fd = await req.formData()
  const file = fd.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'no file' }, { status: 400 })

  const name = file.name || 'upload'
  const lastDot = name.lastIndexOf('.')
  const ext = lastDot >= 0 ? name.slice(lastDot).toLowerCase() : ''
  if (!ALLOWED_EXT.includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type. Allowed: ${ALLOWED_EXT.join(', ')}` },
      { status: 400 }
    )
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'file too large (max 2 MB)' }, { status: 400 })
  }

  const text = await file.text()
  const content =
    ext === '.md'
      ? markdownToHtml(text)
      : `<p>${escapeHtml(text).replace(/\n+/g, '</p><p>')}</p>`
  const titleBase = name.replace(/\.(txt|md)$/i, '').slice(0, 200) || 'Imported document'

  const doc = await createDocument({ ownerId: user.id, title: titleBase, content })
  return NextResponse.json(doc, { status: 201 })
}
