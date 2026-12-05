import { Link, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { NAV_ITEMS } from '@/components/rakshak/Navigation'
import { cn } from '@/lib/utils'

const GROUPS = ['Overview', 'Scanners', 'Intelligence', 'Safety'] as const

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation()

  return (
    <aside
      aria-label="Workspace Sidebar"
      className="flex h-full flex-col justify-between border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#080f1e] p-4"
    >
      <div className="space-y-6">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group)
          return (
            <div key={group}>
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon
                  const isActive =
                    item.to === '/report'
                      ? location.pathname.startsWith('/report')
                      : location.pathname === item.to
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-950 dark:hover:text-white border border-transparent',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Golden Rule of UPI
        </div>
        <p className="mt-1.5 text-amber-700/90 dark:text-amber-200/80 leading-relaxed">
          You never enter a UPI PIN or scan a QR code to <strong>receive</strong> money.
        </p>
      </div>
    </aside>
  )
}
