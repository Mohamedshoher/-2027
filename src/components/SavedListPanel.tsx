import React from 'react';
import { Bookmark, Check, Copy, MapPin, Printer, Trash2 } from 'lucide-react';
import { HALL_META, PublisherRecord } from '../data/types';

interface SavedListPanelProps {
  savedPublishers: PublisherRecord[];
  visitedIds: Set<string>;
  notes: Record<string, string>;
  onToggleVisited: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onRemoveSaved: (id: string) => void;
  onClearAll: () => void;
  onLocateOnMap: (p: PublisherRecord) => void;
  onCopySummary: () => void;
}

export const SavedListPanel: React.FC<SavedListPanelProps> = ({
  savedPublishers,
  visitedIds,
  notes,
  onToggleVisited,
  onUpdateNote,
  onRemoveSaved,
  onClearAll,
  onLocateOnMap,
  onCopySummary,
}) => {
  const grouped = HALL_META.map((hall) => ({
    hall,
    items: savedPublishers
      .filter((p) => p.hall === hall.id)
      .sort((a, b) => {
        if (a.wing !== b.wing) return a.wing.localeCompare(b.wing);
        return Number(a.boothNumber) - Number(b.boothNumber);
      }),
  })).filter((g) => g.items.length > 0);

  const visitedCount = savedPublishers.filter((p) => visitedIds.has(p.id)).length;

  if (savedPublishers.length === 0) {
    return (
      <div className="bg-white border border-[#E4DFD5] rounded-xl p-10 text-center max-w-xl mx-auto mt-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#F4F1EA] text-[#6E685F] mb-4">
          <Bookmark className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-[#1A1815]">قائمة زيارتك فارغة الآن</h2>
        <p className="mt-2 text-sm text-[#615B52] leading-relaxed">
          ابحث عن دور النشر التي تريد زيارتها واضغط على أيقونة الحفظ بجانب كل دار لتجميعها هنا مرتبة حسب الصالة والجناح.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#DDD7CB]">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1815]" style={{ fontFamily: 'var(--font-display)' }}>
            خطة جولتي في المعرض
          </h2>
          <p className="mt-1 text-sm text-[#615B52] tabular-nums">
            {savedPublishers.length} دار نشر محفوظة · تمت زيارة {visitedCount} منها · موزعة على {grouped.length} صالات
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={onCopySummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#1A1815] bg-white border border-[#D9D3C7] hover:bg-[#FAF8F4] rounded-lg whitespace-nowrap transition-colors"
          >
            <Copy className="w-4 h-4" />
            <span>نسخ القائمة</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#1A1815] bg-white border border-[#D9D3C7] hover:bg-[#FAF8F4] rounded-lg whitespace-nowrap transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة</span>
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-[#991B1B] hover:bg-[#FEE2E2]/60 rounded-lg whitespace-nowrap transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>مسح الكل</span>
          </button>
        </div>
      </div>

      <div className="space-y-7">
        {grouped.map(({ hall, items }) => (
          <section key={hall.id} className="bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-[#FAF8F4] border-b border-[#E4DFD5]">
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-bold" style={{ color: hall.accent }}>
                  {hall.label}
                </h3>
                <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                <span className="text-[12.5px] text-[#615B52] tabular-nums">
                  {items.length} دور نشر
                </span>
              </div>
              <span className="font-mono text-[12px] text-[#615B52]" dir="ltr">
                {hall.wings.join(' / ')}
              </span>
            </div>

            <div className="divide-y divide-[#ECE7DC]">
              {items.map((p) => {
                const visited = visitedIds.has(p.id);
                return (
                  <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleVisited(p.id)}
                      aria-label={visited ? 'إلغاء تحديد تمت الزيارة' : 'تحديد تمت الزيارة'}
                      className={`mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-md border shrink-0 transition-colors ${
                        visited
                          ? 'bg-[#14532D] border-[#14532D] text-white'
                          : 'border-[#C7C0B3] bg-white hover:border-[#1E3A8A]'
                      }`}
                    >
                      {visited && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4
                          className={`text-[15px] font-semibold ${
                            visited ? 'text-[#6E685F] line-through' : 'text-[#1A1815]'
                          }`}
                        >
                          {p.name}
                        </h4>
                        <span className="font-mono text-[13px] font-semibold text-[#1E3A8A] tabular-nums shrink-0" dir="ltr">
                          {p.boothCode}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px] text-[#615B52]">
                        {p.area > 0 && <span className="tabular-nums">{p.area} م²</span>}
                        {p.country && (
                          <>
                            <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                            <span>{p.country}</span>
                          </>
                        )}
                        {p.specialty && (
                          <>
                            <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                            <span>{p.specialty}</span>
                          </>
                        )}
                      </div>

                      <input
                        type="text"
                        value={notes[p.id] || ''}
                        onChange={(e) => onUpdateNote(p.id, e.target.value)}
                        placeholder="أضف ملاحظة (مثلاً: اسم كتاب أو رواية تريد شراءها)..."
                        className="mt-2.5 w-full text-[13px] bg-[#FAF8F4] border border-[#E4DFD5] rounded-lg px-3 py-1.5 text-[#1A1815] placeholder:text-[#968E81] focus:outline-none focus:border-[#1E3A8A] focus:bg-white no-print"
                      />
                      {notes[p.id] && (
                        <p className="hidden print:block mt-1 text-xs text-[#4A443C]">
                          ملاحظة: {notes[p.id]}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 no-print">
                      <button
                        type="button"
                        onClick={() => onLocateOnMap(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#1E3A8A] bg-[#EEF2FA] hover:bg-[#E1E8F7] rounded-lg whitespace-nowrap transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>الخريطة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSaved(p.id)}
                        aria-label="حذف من القائمة"
                        title="حذف من القائمة"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#8C8477] hover:text-[#991B1B] hover:bg-[#FEE2E2]/60 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
