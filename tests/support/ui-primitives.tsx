import type { HTMLAttributes } from 'react'

type IconProps = HTMLAttributes<HTMLSpanElement> & { readonly size?: number }

function Icon({ size: _size, ...props }: IconProps) {
  return <span aria-hidden="true" {...props} />
}

export const IconSearchOutlineRegular = Icon
export const IconChecklistOutlineMedium = Icon
