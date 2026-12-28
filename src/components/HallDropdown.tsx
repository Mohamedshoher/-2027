import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { HALL_COUNTS } from '../data/publishers';
import { HALL_META } from '../data/types';

interface HallDropdownProps {
  value: number | 'all';
  onChange: (hall: number | 'all') => void;
  compact?: boolean;
  fullWidth?: boolean;
}

export const HallDropdown: React.FC<HallDropdownProps> = ({
  value,
  onChange,
  compact = false,
  fullWidth = false,
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const totalCount = Object.values(HALL_COUNTS).reduce((a, b) => a + b, 0);
  const currentHall = value === 'all' ? null : HALL_META[value - 1];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={`relative ${fullWidth ? 'w-full' : 'shrink-0'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="اختيار الصالة"
        className={`inline-flex items-center justify-between gap-2 bg-white border border-[#D9D3C7] hover:border-[#1E3A8A]/50 rounded-xl text-[#1A1815] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
          compact ? 'h-9 px-3 text-[13px]' : 'h-10 px-3.5 text-[13.5px]'
        } ${fullWidth ? 'w-full' : 'whitespace-nowrap'}`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {currentHall ? (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: currentHall.accent }}
              aria-hidden="true"
            />
          ) : (
            <span
              className="w-2 h-2 rounded-full bg-[#1E3A8A] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="font-semibold truncate">
            {currentHall ? currentHall.label : 'كل الصالات'}
          </span>
          {!compact && (
            <span className="text-[12px] text-[#6E685F] tabular-nums hidden sm:inline">
              ({currentHall ? HALL_COUNTS[currentHall.id] || 0 : totalCount})
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#6E685F] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="قائمة الصالات"
          className={`absolute z-50 mt-1.5 bg-white border border-[#DDD7CB] rounded-xl shadow-xl overflow-hidden ${
            fullWidth ? 'inset-x-0' : 'left-0 sm:right-0 sm:left-auto w-[280px]'
          }`}
        >
          <div className="p-1.5 max-h-[65vh] overflow-y-auto subtle-scroll">
            <button
              type="button"
              role="option"
              aria-selected={value === 'all'}
              onClick={() => {
                onChange('all');
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-right transition-colors ${
                value === 'all'
                  ? 'bg-[#EEF2FA] text-[#1E3A8A]'
                  : 'text-[#1A1815] hover:bg-[#FAF8F4]'
              }`}
            >
              <div>
                <div className="text-[13.5px] font-semibold">كل الصالات (1 – 6)</div>
                <div className="text-[11.5px] text-[#6E685F] tabular-nums">
                  بحث شامل في {totalCount} دار نشر وجناح
                </div>
              </div>
              {value === 'all' && <Check className="w-4 h-4 shrink-0" />}
            </button>

            <div className="my-1.5 border-t border-[#ECE7DC]" />

            {HALL_META.map((h) => {
              const selected = value === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(h.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-right transition-colors ${
                    selected ? 'bg-[#EEF2FA]' : 'hover:bg-[#FAF8F4]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: h.accent }}
                        aria-hidden="true"
                      />
                      <span
                        className="text-[13.5px] font-semibold"
                        style={{ color: selected ? h.accent : '#1A1815' }}
                      >
                        {h.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#7A7266]" dir="ltr">
                        {h.wings.join(' · ')}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#6E685F] truncate tabular-nums">
                      {HALL_COUNTS[h.id] || 0} دار · {h.description}
                    </div>
                  </div>
                  {selected && (
                    <Check
                      className="w-4 h-4 shrink-0"
                      style={{ color: h.accent }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
