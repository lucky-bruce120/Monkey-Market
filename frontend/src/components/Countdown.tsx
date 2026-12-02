import { useEffect, useState } from 'react';
import { countdown } from '@/utils/format';

export function Countdown({ until, compact = false }: { until: string; compact?: boolean }) {
  const [time, setTime] = useState(() => countdown(until));
  useEffect(() => {
    const timer = setInterval(() => setTime(countdown(until)), 1000);
    return () => clearInterval(timer);
  }, [until]);
  const boxes = [
    [time.days, 'Days'], [time.hours, 'Hrs'], [time.minutes, 'Min'], [time.seconds, 'Sec'],
  ] as const;
  return (
    <div className="flex items-center gap-1.5">
      {boxes.map(([value, label]) => (
        <div key={label} className={compact ? 'text-center' : 'rounded-lg bg-white/15 px-2.5 py-1.5 text-center backdrop-blur'}>
          <div className={compact ? 'text-sm font-bold tabular-nums' : 'text-lg font-bold tabular-nums'}>{String(value).padStart(2, '0')}</div>
          <div className={compact ? 'text-[9px] uppercase text-gray-400' : 'text-[10px] uppercase tracking-wide text-orange-100'}>{label}</div>
        </div>
      ))}
    </div>
  );
}
