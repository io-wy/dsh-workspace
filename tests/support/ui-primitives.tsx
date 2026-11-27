import type { ComponentProps, HTMLAttributes } from 'react'

export function Modal({ title, closeLabel, onClose, description, children, footer }: ComponentProps<typeof import('@deepseek-ai/dsh-client-ui-primitives').Modal>) {
  return (
    <section role="dialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <button type="button" aria-label={closeLabel} onClick={onClose}>×</button>
      <p>{description}</p>
      {children}
      {footer}
    </section>
  )
}

type IconProps = HTMLAttributes<HTMLSpanElement> & { readonly size?: number }

function Icon({ size: _size, ...props }: IconProps) {
  return <span aria-hidden="true" {...props} />
}

export const IconSearchOutlineRegular = Icon
export const IconChecklistOutlineMedium = Icon
