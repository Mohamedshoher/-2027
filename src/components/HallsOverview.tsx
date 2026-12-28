import React from 'react';
import { ArrowLeft, Download, Map } from 'lucide-react';
import { ALL_MAPS_PDF_URL, HALL_META } from '../data/types';
import { HALL_COUNTS, WING_COUNTS } from '../data/publishers';

interface HallsOverviewProps {
  onSelectHall: (hallId: number, wing?: string) => void;
  onOpenHallMap: (hallId: number) => void;
}

export const HallsOverview: React.FC<HallsOverviewProps> = ({
  onSelectHall,
  onOpenHallMap,
}) => {
  const totalCount = Object.values(HALL_COUNTS).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-7 border-b border-[#DDD7CB]">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1815]" style={{ fontFamily: 'var(--font-display)' }}>
            خرائط وتسكين صالات المعرض
          </h2>
          <p className="mt-1.5 text-sm text-[#615B52] tabular-nums">
            إجمالي {totalCount} دار نشر وجناح رسمي موزعة على 6 صالات عرض بمركز مصر للمعارض الدولية
          </p>
        </div>
        <a
          href={ALL_MAPS_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A8A] hover:bg-[#172F73] rounded-lg whitespace-nowrap transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>تحميل جميع الخرائط (PDF)</span>
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {HALL_META.map((hall) => (
          <article
            key={hall.id}
            className="flex flex-col bg-white border border-[#E4DFD5] rounded-xl p-5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3
                className="text-xl font-bold"
                style={{ fontFamily: 'var(--font-display)', color: hall.accent }}
              >
                {hall.label}
              </h3>
              <span className="text-[12.5px] text-[#615B52] tabular-nums">
                {HALL_COUNTS[hall.id] || 0} دار وجناح
              </span>
            </div>

            <p className="mt-2 text-[13.5px] text-[#524C44] leading-relaxed flex-1">
              {hall.description}
            </p>

            {/* Interactive wing jump controls */}
            <div className="mt-4 pt-3 border-t border-[#ECE7DC]">
              <p className="text-[12px] text-[#6E685F] mb-2">تصفح حسب الجناح:</p>
              <div className="flex flex-wrap gap-1.5">
                {hall.wings.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSelectHall(hall.id, w)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium bg-[#FAF8F4] border border-[#E4DFD5] hover:border-[#1E3A8A]/40 hover:bg-[#EEF2FA] rounded-lg text-[#1A1815] transition-colors"
                  >
                    <span className="font-mono font-semibold" style={{ color: hall.accent }}>
                      {w}
                    </span>
                    <span className="text-[#6E685F] tabular-nums">({WING_COUNTS[w] || 0})</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenHallMap(hall.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[13px] font-medium text-white bg-[#1A1815] hover:bg-[#2F2B26] rounded-lg whitespace-nowrap transition-colors"
              >
                <Map className="w-4 h-4" />
                <span>عرض الخريطة</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectHall(hall.id)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-[13px] font-medium text-[#1A1815] bg-[#FAF8F4] border border-[#DDD7CB] hover:bg-[#EFECE4] rounded-lg whitespace-nowrap transition-colors"
                title="تصفح دور الصالة"
              >
                <span>الدور</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <a
                href={hall.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`تحميل ملف تسكين ${hall.label} PDF`}
                aria-label={`تحميل ملف تسكين ${hall.label} PDF`}
                className="inline-flex items-center justify-center w-9 h-9 text-[#524C44] bg-[#FAF8F4] border border-[#DDD7CB] hover:bg-[#EFECE4] rounded-lg shrink-0 transition-colors"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
