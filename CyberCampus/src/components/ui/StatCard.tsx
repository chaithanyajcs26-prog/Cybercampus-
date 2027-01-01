import type { LucideIcon } from 'lucide-react';

type AccentTone = 'neutral' | 'healthy' | 'warning' | 'critical';

const TONE_ICON_STYLES: Record<AccentTone, string> = {
  neutral: 'border-sky-500/25 bg-sky-500/10 text-sky-400',
  healthy: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
  warning: 'border-orange-500/25 bg-orange-500/10 text-orange-400',
  critical: 'border-rose-500/25 bg-rose-500/10 text-rose-400',
};

const TONE_DELTA_STYLES: Record<AccentTone, string> = {
  neutral: 'text-slate-400',
  healthy: 'text-emerald-400',
  warning: 'text-orange-300',
  critical: 'text-rose-300',
};

interface StatCardProps {
  label: string;
  value: string | number;
  delta: string;
  icon: LucideIcon;
  tone?: AccentTone;
}

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  tone = 'neutral',
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0d1424] p-5 shadow-[0_8px_24px_rgba(2,6,23,0.45)] transition-colors hover:border-slate-700/80">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{label}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-50 tabular-nums">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${TONE_ICON_STYLES[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className={`mt-3 text-xs font-medium ${TONE_DELTA_STYLES[tone]}`}>{delta}</p>
    </div>
  );
}
