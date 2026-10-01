import { Check } from 'lucide-react';

export type ChecklistStatus = 'done' | 'active' | 'pending';

interface ChecklistItemProps {
  label: string;
  status: ChecklistStatus;
  isLast?: boolean;
}

export default function ChecklistItem({ label, status, isLast = false }: ChecklistItemProps) {
  return (
    <div className={`flex items-center gap-3 py-2.5 ${!isLast ? 'border-b border-border' : ''}`}>
      {status === 'done' && (
        <div className="w-[22px] h-[22px] rounded-full bg-gold flex items-center justify-center flex-shrink-0">
          <Check size={13} className="text-card" />
        </div>
      )}

      {status === 'active' && (
        <div className="w-[22px] h-[22px] rounded-full border-2 border-gold flex items-center justify-center flex-shrink-0">
          <div className="w-2 h-2 rounded-full bg-gold" />
        </div>
      )}

      {status === 'pending' && (
        <div className="w-[22px] h-[22px] rounded-full border-[1.5px] border-border flex-shrink-0" />
      )}

      <span className={`text-sm ${status === 'pending' ? 'text-faint' : 'text-ink'}`}>
        {label}
      </span>
    </div>
  );
}
