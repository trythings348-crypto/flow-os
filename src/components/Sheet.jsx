import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

/** The part of the screen that the iOS keyboard leaves visible. */
function useVisibleArea() {
  const [area, setArea] = useState({ height: window.innerHeight, keyboard: 0 })
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () =>
      setArea({
        height: viewport.height,
        keyboard: Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
      })
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])
  return area
}

const isTyping = () => document.activeElement?.matches('input, textarea')

/**
 * Bottom sheet on the native <dialog>, which handles focus trapping and Escape.
 * Mark the field to focus first with data-autofocus.
 */
export default function Sheet({ title, onClose, onSubmit, footer, children }) {
  const ref = useRef(null)
  const { height, keyboard } = useVisibleArea()

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    const first = dialog.querySelector('[data-autofocus]')
    if (first) first.focus({ preventScroll: true })
    else dialog.focus()
    return () => dialog.close()
  }, [])

  // A tap outside first puts the keyboard away, so a half-filled form isn't lost by accident.
  const onBackdrop = (event) => {
    if (event.target !== ref.current) return
    if (isTyping()) document.activeElement.blur()
    else onClose()
  }

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      className="sheet fixed inset-x-0 top-auto m-0 mx-auto w-full max-w-lg overflow-hidden rounded-t-3xl border border-b-0 border-line bg-card text-text outline-none"
      style={{ bottom: keyboard, maxHeight: height - 24 }}
      onPointerDown={onBackdrop}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <form
        noValidate
        className="flex flex-col"
        style={{ maxHeight: height - 24 }}
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between ps-5 pe-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            aria-label="סגירה"
            className="grid size-11 place-items-center rounded-full text-muted active:bg-raised"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>
        <div className="flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
        <div
          className="flex shrink-0 gap-3 border-t border-line px-5 pt-3"
          style={{ paddingBottom: keyboard ? 12 : 'calc(env(safe-area-inset-bottom) + 12px)' }}
        >
          {footer}
        </div>
      </form>
    </dialog>
  )
}
