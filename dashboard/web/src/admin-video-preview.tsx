import { useEffect, useRef, useState } from 'react'
import type { Item, Post } from './api'
import { Button } from './ui'
import { Video } from './video'

function preparationStatus(item: Item) {
  if (item.derive_status === 'failed') return item.derive_error || 'Preparation failed'
  if (item.derive_status !== 'ready') return 'Preparing…'
  if (item.kind === 'pdf') return `${item.pages} pages ready`
  return item.kind === 'video' ? 'Video ready' : 'Photo ready'
}

export function AdminVideoPreview({ post, onEnroll }: { post: Post; onEnroll?: () => void }) {
  const [previewId, setPreviewId] = useState<string | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const preview = useRef<HTMLElement | null>(null)
  const selected = post.items.find(item => post.status === 'draft' &&
    item.id === previewId && item.kind === 'video' && item.derive_status === 'ready')
  useEffect(() => { preview.current?.focus() }, [selected?.id])

  if (!post.items.length) return null

  return <div className="space-y-3">
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {post.items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
        <div className="min-w-0">
          <p className="break-words font-medium text-neutral-900 dark:text-neutral-100">{item.filename}</p>
          <p className={item.derive_status === 'failed' ? 'text-red-700 dark:text-red-400' : 'text-neutral-600 dark:text-neutral-400'}>{preparationStatus(item)}</p>
        </div>
        {post.status === 'draft' && item.kind === 'video' && item.derive_status === 'ready' && (
          <Button variant="secondary" className="text-sm" aria-label={`Watch video: ${item.filename}`}
            aria-expanded={selected?.id === item.id} aria-controls={selected?.id === item.id ? 'admin-video-preview' : undefined}
            onClick={event => {
              opener.current = event.currentTarget
              setPreviewId(current => current === item.id ? null : item.id)
            }}>Watch video</Button>
        )}
      </li>)}
    </ul>
    {selected && <section id="admin-video-preview" ref={preview} tabIndex={-1} aria-label="Draft video preview" className="scroll-mt-20 space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 break-words font-semibold">Preview · {selected.filename}</h3>
        <Button variant="quiet" onClick={() => {
          setPreviewId(null)
          opener.current?.focus()
        }}>Close preview</Button>
      </div>
      {onEnroll ? <>
        <p className="text-sm">Complete your enrollment selfie to watch this draft.</p>
        <Button onClick={onEnroll}>Complete enrollment</Button>
      </> : <Video key={selected.id} item={selected} nextLabel="" onNext={() => {}}
        end={<p className="text-sm">End of preview</p>} />}
    </section>}
  </div>
}
