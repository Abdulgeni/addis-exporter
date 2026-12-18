import { getTranslations } from 'next-intl/server'
import type { SessionUser } from '@/lib/session'
import { SignOutButton } from './SignOutButton'

export async function SessionBar({ user }: { user: SessionUser }) {
  const t = await getTranslations('portal')
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 card-tex rounded-2xl border border-black/10 bg-white p-4">
      <p>
        {t('session.as', { name: user.name || user.email })}
        <span className="ml-2 rounded-full bg-bean-2 px-3 py-1 text-sm">{t(`session.role.${user.role}`)}</span>
      </p>
      <SignOutButton />
    </div>
  )
}
