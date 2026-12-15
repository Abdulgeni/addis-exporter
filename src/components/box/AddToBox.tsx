'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { addItem, removeItem, useSampleBox } from './store'

export function AddToBox({
  lotId,
  name,
  process,
  disabled,
}: {
  lotId: string
  name: string
  process: string
  disabled?: boolean
}) {
  const t = useTranslations('offer')
  const box = useSampleBox()
  const [msg, setMsg] = useState('')
  const inBox = box.some((b) => b.lotId === lotId)
  if (disabled) return <p className="text-sm text-black/65">{t('noSample')}</p>
  return (
    <div>
      <button
        type="button"
        aria-pressed={inBox}
        onClick={() => {
          if (inBox) {
            removeItem(lotId)
            setMsg('')
            return
          }
          const r = addItem({ lotId, name, process })
          setMsg(r.ok ? '' : r.reason === 'full' ? t('boxFull') : '')
        }}
        className="inline-flex min-h-11 items-center rounded-full border border-canopy px-5 py-2 font-medium aria-pressed:bg-canopy aria-pressed:text-mist"
      >
        {inBox ? t('inBox') : t('addToBox')}
      </button>
      <p role="status" className="mt-1 text-sm text-[#7a2a12]">
        {msg}
      </p>
    </div>
  )
}
