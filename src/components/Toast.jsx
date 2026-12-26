import { useEffect, useEffectEvent } from 'react'

export default function Toast({ text, action, onDone }) {
  const done = useEffectEvent(onDone)

  useEffect(() => {
    const timer = setTimeout(done, action ? 6000 : 2400)
    return () => clearTimeout(timer)
  }, [action])

  return (
    <div
      role="status"
      className="toast fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+9.25rem)] z-30 mx-auto flex min-h-12 w-fit max-w-[calc(100%-2rem)] items-center gap-4 rounded-2xl border border-line bg-raised px-5 text-[15px] shadow-lg shadow-black/40"
    >
      <span className="py-3">{text}</span>
      {action && (
        <button
          type="button"
          className="-me-2 h-12 shrink-0 px-2 font-semibold"
          onClick={() => {
            action.run()
            onDone()
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
