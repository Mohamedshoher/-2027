import React, { useEffect, useMemo, useRef } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { INDEXED_PUBLISHERS, searchPublishers } from '../data/publishers';
import { HALL_META, PublisherRecord } from '../data/types';
import { HallDropdown } from './HallDropdown';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  selectedHall: number | 'all';
  onHallChange: (hall: number | 'all') => void;
  onPickPublisher: (p: PublisherRecord) => void;
}

const QUICK_SUGGESTIONS = ['الشروق', 'عصير الكتب', 'نهضة مصر', 'الأزهر', 'ضيف الشرف', 'B16', 'D33'];

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  query,
  onQueryChange,
  selectedHall,
  onHallChange,
  onPickPublisher,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open, onClose]);

  const instantMatches = useMemo(() => {
    const base =
      selectedHall === 'all'
        ? INDEXED_PUBLISHERS
        : INDEXED_PUBLISHERS.filter((i) => i.record.hall === selectedHall);
    if (!query.trim()) return [];
    return searchPublishers(base, query)
      .slice(0, 24)
      .map((i) => i.record);
  }, [query, selectedHall]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-20 bg-[#1A1815]/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="بحث سريع في المعرض"
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E4DFD5] overflow-hidden max-h-[86vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top sheet handle for mobile */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#D9D3C7]" />
        </div>

        <div className="p-3.5 sm:p-4 border-b border-[#E4DFD5] bg-[#FAF8F4]">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4.5 h-4.5 text-[#1E3A8A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="اكتب اسم الدار أو رقم الجناح..."
                className="w-full h-11 pr-10 pl-9 text-[15px] bg-white border border-[#1E3A8A]/35 rounded-xl text-[#1A1815] placeholder:text-[#8C8477] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C8477] hover:text-[#1A1815] rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة البحث"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white border border-[#D9D3C7] text-[#524C44] hover:text-[#1A1815] hover:bg-[#EFECE4] shrink-0 transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <HallDropdown
                value={selectedHall}
                onChange={onHallChange}
                compact
                fullWidth
              />
            </div>
            {query.trim() && (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 h-9 text-[12.5px] font-medium text-white bg-[#1E3A8A] hover:bg-[#172F73] rounded-xl whitespace-nowrap shrink-0 transition-colors tabular-nums"
              >
                عرض الكل ({instantMatches.length >= 24 ? '+24' : instantMatches.length})
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scroll min-h-[200px]">
          {!query.trim() ? (
            <div className="p-4 sm:p-5">
              <p className="text-[12.5px] font-medium text-[#615B52] mb-2.5">
                أبحاث سريعة شائعة:
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onQueryChange(term)}
                    className="px-3 py-2 text-[13px] font-medium bg-[#FAF8F4] border border-[#E4DFD5] hover:border-[#1E3A8A]/40 hover:bg-[#EEF2FA] rounded-xl text-[#1A1815] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-[12.5px] text-[#7A7266] leading-relaxed">
                يمكنك البحث بدون همزات أو تشكيل، أو كتابة كود الجناح مباشرة مثل{' '}
                <span className="font-mono font-semibold text-[#1A1815]" dir="ltr">
                  A14
                </span>{' '}
                أو{' '}
                <span className="font-mono font-semibold text-[#1A1815]" dir="ltr">
                  M36
                </span>
                .
              </p>
            </div>
          ) : instantMatches.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-[14.5px] font-semibold text-[#1A1815]">
                لا توجد نتائج مطابقة
              </p>
              <p className="mt-1 text-[13px] text-[#615B52]">
                {selectedHall !== 'all'
                  ? 'جرّب تغيير الصالة إلى "كل الصالات" للبحث الشامل.'
                  : 'جرّب البحث بكلمة أقصر أو برقم الجناح.'}
              </p>
              {selectedHall !== 'all' && (
                <button
                  type="button"
                  onClick={() => onHallChange('all')}
                  className="mt-3 px-3.5 py-2 text-[13px] font-medium text-white bg-[#1E3A8A] rounded-xl"
                >
                  البحث في كل الصالات
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#ECE7DC]">
              {instantMatches.map((p) => {
                const h = HALL_META[p.hall - 1];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onPickPublisher(p);
                      onClose();
                    }}
                    className="w-full px-4 py-3 text-right flex items-center justify-between gap-3 hover:bg-[#FAF8F4] active:bg-[#EEF2FA] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[14.5px] font-semibold text-[#1A1815] truncate">
                        {p.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#615B52]">
                        <span className="font-medium" style={{ color: h?.accent }}>
                          {h?.label}
                        </span>
                        <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                        <span className="font-mono font-semibold text-[#1A1815] tabular-nums" dir="ltr">
                          {p.boothCode}
                        </span>
                        {p.area > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                            <span className="tabular-nums">{p.area} م²</span>
                          </>
                        )}
                        {p.country && (
                          <>
                            <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                            <span className="truncate">{p.country}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#EEF2FA] text-[#1E3A8A] shrink-0">
                      <MapPin className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
