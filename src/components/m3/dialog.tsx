'use client'

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { IconButton } from '@/components/m3/button'
import { Icon, type IconName } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

/** A dialog, or a sheet: at the bottom on phones and at the side on wider screens. */
export function Dialog({
  open,
  onClose,
  title,
  icon,
  sheet,
  actions,
  children
}: {
  open: boolean
  onClose: () => void
  title: string
  icon?: IconName
  sheet?: boolean
  actions?: ReactNode
  children: ReactNode
}) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)

  // A layout effect closes the dialog before React removes it, so focus returns to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={() => {
        // The event arrives late. In development, React may have opened the dialog again by then.
        if (!ref.current?.open) onClose()
      }}
      // The padding belongs to the dialog too, so compare the position with its box.
      onPointerDown={({ currentTarget, target, clientX: x, clientY: y }) => {
        const box = currentTarget.getBoundingClientRect()
        if (target === currentTarget && (x < box.left || x > box.right || y < box.top || y > box.bottom)) onClose()
      }}
      className={cn('dialog scroll-thin', sheet && 'sheet')}
    >
      {sheet ? (
        <>
          <span aria-hidden className="mx-auto -mt-2 mb-4 block h-1 w-8 rounded-full bg-on-surface-variant/40 md:hidden" />
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id={id} className="type-title-lg">
              {title}
            </h2>
            <IconButton icon="close" label="Close" tip="end" onClick={onClose} />
          </div>
        </>
      ) : (
        <>
          {icon && <Icon name={icon} className="mx-auto mb-4 text-secondary" />}
          <h2 id={id} className={cn('type-headline-sm mb-4', icon && 'text-center')}>
            {title}
          </h2>
        </>
      )}
      {children}
      {actions && <div className="mt-6 flex flex-wrap justify-end gap-2">{actions}</div>}
    </dialog>
  )
}
