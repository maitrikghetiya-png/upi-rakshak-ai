import { motion } from 'framer-motion'
import { HelpCircle, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { RiskLevel } from '@/types/fraud'

export function RiskScoreGauge({
  score,
  riskLevel,
  scamCategory,
  compact = false,
}: {
  score: number
  riskLevel: RiskLevel
  scamCategory: string
  compact?: boolean
}) {
  const clamped = Math.max(0, Math.min(100, score))
  const radius = compact ? 42 : 58
  const stroke = compact ? 8 : 10
  const normalizedRadius = radius - stroke / 2
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (clamped / 100) * circumference

  const config =
    riskLevel === 'HIGH_RISK'
      ? {
          color: '#ef4444',
          textClass: 'text-red-600 dark:text-red-400',
          badgeVariant: 'danger' as const,
          label: 'HIGH RISK — STOP',
          Icon: ShieldAlert,
        }
      : riskLevel === 'MEDIUM_RISK' || riskLevel === 'CAUTION'
        ? {
            color: '#f59e0b',
            textClass: 'text-amber-600 dark:text-amber-400',
            badgeVariant: 'warning' as const,
            label: 'MEDIUM RISK — VERIFY',
            Icon: ShieldQuestion,
          }
        : riskLevel === 'INSUFFICIENT_INFORMATION'
          ? {
              color: '#64748b',
              textClass: 'text-slate-600 dark:text-slate-300',
              badgeVariant: 'secondary' as const,
              label: 'INSUFFICIENT INFO',
              Icon: HelpCircle,
            }
          : {
              color: '#10b981',
              textClass: 'text-emerald-600 dark:text-emerald-400',
              badgeVariant: 'default' as const,
              label: 'LOW RISK (Not Proof of Safety)',
              Icon: ShieldCheck,
            }

  const Icon = config.Icon

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative flex items-center justify-center shrink-0">
        <svg height={radius * 2} width={radius * 2} className="-rotate-90">
          <circle
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <motion.circle
            stroke={config.color}
            fill="transparent"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={cn(
              'font-display font-extrabold',
              compact ? 'text-xl' : 'text-3xl',
              config.textClass,
            )}
          >
            {clamped}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            / 100
          </span>
        </div>
      </div>

      <div className="text-center sm:text-left space-y-2">
        <Badge variant={config.badgeVariant} className="px-3 py-1 text-xs">
          <Icon className="h-3.5 w-3.5" />
          {config.label}
        </Badge>
        <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
          {scamCategory}
        </h3>
      </div>
    </div>
  )
}
