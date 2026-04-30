'use client'
import { useState, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import { useRouter } from 'next/navigation'
import ShareModal from '@/components/ShareModal'

type ShareInfo = { id: string; user: { id: string; name: string } }
type UserOpt = { id: string; name: string; email: string }

export default function EditorClient(props: {
  docId: string
  initialTitle: string
  initialContent: string
  ownerName: string
  ownerId: string
  isOwner: boolean
  currentUserId: string
  allUsers: UserOpt[]
  shares: ShareInfo[]
}) {
  const router = useRouter()
  const [title, setTitle] = useState(props.initialTitle)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [showShare, setShowShare] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const editor = useEditor({
    extensions: [StarterKit, Underline],
    content: props.initialContent || '<p></p>',
    editorProps: { attributes: { class: 'tiptap' } },
    onUpdate: ({ editor }) => scheduleSave(title, editor.getHTML()),
    immediatelyRender: false
  })

  function scheduleSave(t: string, c: string) {
    setSaveState('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => save(t, c), 800)
  }

  async function save(t: string, c: string) {
    try {
      const res = await fetch(`/api/documents/${props.docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: t, content: c })
      })
      if (!res.ok) throw new Error('save failed')
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }

  function handleTitleChange(v: string) {
    setTitle(v)
    if (editor) scheduleSave(v, editor.getHTML())
  }

  if (!editor) return <div className="text-gray-500">Loading editor…</div>

  const btn = 'px-2 py-1 rounded text-sm hover:bg-gray-100 border border-transparent'
  const btnActive = 'bg-gray-200 border-gray-300'

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="text-2xl font-bold bg-transparent outline-none flex-1 border-b border-transparent focus:border-gray-300 px-1"
          aria-label="Document title"
          maxLength={200}
          readOnly={!props.isOwner && false /* sharees can also rename in MVP */}
        />
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500" aria-live="polite">
            {saveState === 'saving' && 'Saving…'}
            {saveState === 'saved' && 'Saved'}
            {saveState === 'error' && <span className="text-red-600">Save failed — retry</span>}
          </span>
          {props.isOwner && (
            <button
              onClick={() => setShowShare(true)}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Share
            </button>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-500 mb-3">
        Owner: {props.ownerName}
        {!props.isOwner && ' · You have shared access'}
      </div>

      <div className="rounded border border-gray-200 bg-white">
        <div className="flex flex-wrap gap-1 border-b border-gray-200 px-2 py-1.5">
          <button onClick={() => editor.chain().focus().toggleBold().run()} className={`${btn} ${editor.isActive('bold') ? btnActive : ''}`} title="Bold (Ctrl+B)"><b>B</b></button>
          <button onClick={() => editor.chain().focus().toggleItalic().run()} className={`${btn} ${editor.isActive('italic') ? btnActive : ''}`} title="Italic (Ctrl+I)"><i>I</i></button>
          <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={`${btn} ${editor.isActive('underline') ? btnActive : ''}`} title="Underline (Ctrl+U)"><u>U</u></button>
          <span className="mx-1 self-stretch w-px bg-gray-300" />
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={`${btn} ${editor.isActive('heading', { level: 1 }) ? btnActive : ''}`}>H1</button>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={`${btn} ${editor.isActive('heading', { level: 2 }) ? btnActive : ''}`}>H2</button>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={`${btn} ${editor.isActive('heading', { level: 3 }) ? btnActive : ''}`}>H3</button>
          <button onClick={() => editor.chain().focus().setParagraph().run()} className={`${btn} ${editor.isActive('paragraph') ? btnActive : ''}`}>P</button>
          <span className="mx-1 self-stretch w-px bg-gray-300" />
          <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={`${btn} ${editor.isActive('bulletList') ? btnActive : ''}`}>• List</button>
          <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`${btn} ${editor.isActive('orderedList') ? btnActive : ''}`}>1. List</button>
          <span className="mx-1 self-stretch w-px bg-gray-300" />
          <button onClick={() => editor.chain().focus().undo().run()} className={btn} title="Undo (Ctrl+Z)">↶</button>
          <button onClick={() => editor.chain().focus().redo().run()} className={btn} title="Redo (Ctrl+Y)">↷</button>
        </div>
        <div className="px-4">
          <EditorContent editor={editor} />
        </div>
      </div>

      {showShare && (
        <ShareModal
          docId={props.docId}
          allUsers={props.allUsers}
          ownerId={props.ownerId}
          existingShares={props.shares}
          onClose={() => {
            setShowShare(false)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
