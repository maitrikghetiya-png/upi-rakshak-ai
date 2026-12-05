import {
  FileText,
  Gamepad2,
  Home,
  LayoutDashboard,
  Link2,
  Lock,
  Menu,
  MessageSquareWarning,
  MessagesSquare,
  Moon,
  PhoneCall,
  QrCode,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useRakshak } from '@/context/RakshakContext'
import { cn } from '@/lib/utils'

export const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, group: 'Overview' },
  { to: '/dashboard', label: 'Security Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { to: '/scan/message', label: 'Message Scanner', icon: MessageSquareWarning, group: 'Scanners' },
  { to: '/scan/qr', label: 'QR Scanner', icon: QrCode, group: 'Scanners' },
  { to: '/scan/url', label: 'URL Scanner', icon: Link2, group: 'Scanners' },
  { to: '/scan/conversation', label: 'Conversation Analyzer', icon: MessagesSquare, group: 'Scanners' },
  { to: '/report', label: 'Fraud Report', icon: FileText, group: 'Intelligence' },
  { to: '/simulator', label: 'Scam Simulator', icon: Gamepad2, group: 'Intelligence' },
  { to: '/emergency', label: 'Emergency 1930', icon: PhoneCall, group: 'Safety' },
  { to: '/privacy', label: 'Privacy & About', icon: Lock, group: 'Safety' },
] as const

export function Navigation({
  mobileMenuOpen,
  onToggleMobileMenu,
  showSidebarToggle = true,
}: {
  mobileMenuOpen?: boolean
  onToggleMobileMenu?: () => void
  showSidebarToggle?: boolean
}) {
  const { theme, toggleTheme } = useRakshak()
  const location = useLocation()

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#060b16]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {showSidebarToggle && onToggleMobileMenu && (
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={onToggleMobileMenu}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500/25 transition-colors">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-slate-950 dark:text-white">
                UPI Rakshak <span className="text-emerald-600 dark:text-emerald-400">AI</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Check before you pay
              </span>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
          {[
            { to: '/dashboard', label: 'Dashboard' },
            { to: '/scan/message', label: 'Scanners' },
            { to: '/simulator', label: 'Simulator' },
            { to: '/privacy', label: 'Privacy' },
          ].map((link) => {
            const active =
              location.pathname === link.to ||
              (link.to === '/scan/message' && location.pathname.startsWith('/scan/'))
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60',
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link to="/emergency">
            <Button variant="destructive" size="sm" className="gap-1.5">
              <PhoneCall className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Emergency</span> 1930
            </Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
