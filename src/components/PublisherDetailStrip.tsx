import React from 'react';
import { Bookmark, Check, Copy, MapPin, Navigation } from 'lucide-react';
import { HALL_META, PublisherRecord } from '../data/types';

interface PublisherDetailStripProps {
  publisher: PublisherRecord;
  sharedPartners: PublisherRecord[];
  nearbyPublishers: PublisherRecord[];
  isSaved: boolean;
  isVisited: boolean;
  onToggleSave: (id: string) => void;
  onToggleVisited: (id: string) => void;
  onCopyLocation: (p: PublisherRecord) => void;
  onSelectPublisher: (p: PublisherRecord) => void;
}

export const PublisherDetailStrip: React.FC<PublisherDetailStripProps> = ({
  publisher,
  sharedPartners,
  nearbyPublishers,
  isSaved,
  isVisited,
  onToggleSave,
  onToggleVisited,
  onCopyLocation,
  onSelectPublisher,
}) => {
  const hall = HALL_META[publisher.hall - 1];

  return (
    <div className="mt-3 bg-white border border-[#E4DFD5] rounded-xl p-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#615B52]">
            <span className="font-semibold" style={{ color: hall?.accent }}>
              {hall?.label}
            </span>
            <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
            <span>جناح</span>
            <span className="font-mono text-[13px] font-semibold text-[#1A1815] tabular-nums" dir="ltr">
              {publisher.boothCode}
            </span>
            {publisher.area > 0 && (
              <>
                <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                <span className="tabular-nums">{publisher.area} م²</span>
              </>
            )}
            {publisher.country && (
              <>
                <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                <span>{publisher.country}</span>
              </>
            )}
            {publisher.specialty && (
              <>
                <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
                <span>{publisher.specialty}</span>
              </>
            )}
          </div>

          <h2 className="mt-1.5 text-[17px] sm:text-[18px] font-bold text-[#1A1815] leading-snug">
            {publisher.name}
          </h2>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onCopyLocation(publisher)}
            className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 sm:py-2 text-[12.5px] font-medium text-[#1A1815] bg-[#FAF8F4] border border-[#DDD7CB] hover:bg-[#EFECE4] rounded-xl sm:rounded-lg whitespace-nowrap transition-colors"
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>نسخ</span>
            <span className="hidden sm:inline">الموقع</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleVisited(publisher.id)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 sm:py-2 text-[12.5px] font-medium rounded-xl sm:rounded-lg border whitespace-nowrap transition-colors ${
              isVisited
                ? 'bg-[#14532D] border-[#14532D] text-white'
                : 'bg-[#FAF8F4] border-[#DDD7CB] text-[#1A1815] hover:bg-[#EFECE4]'
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{isVisited ? 'تمت' : 'زرتها'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(publisher.id)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] sm:min-h-0 sm:py-2 text-[12.5px] font-medium rounded-xl sm:rounded-lg whitespace-nowrap transition-colors ${
              isSaved
                ? 'bg-[#1E3A8A] text-white hover:bg-[#172F73]'
                : 'bg-[#1A1815] text-white hover:bg-[#312D28]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? 'محفوظة' : 'احفظ'}</span>
          </button>
        </div>
      </div>

      {/* Shared booth partners */}
      {sharedPartners.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#ECE7DC]">
          <p className="text-[12px] font-medium text-[#78350F] mb-1.5">
            تشارك نفس الجناح ({publisher.boothCode}) مع:
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {sharedPartners.map((partner) => (
              <button
                key={partner.id}
                type="button"
                onClick={() => onSelectPublisher(partner)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1E3A8A] hover:underline"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{partner.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Nearby booths in the same hall */}
      {nearbyPublishers.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#ECE7DC]">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#615B52] mb-2">
            <Navigation className="w-3.5 h-3.5 text-[#1E3A8A]" />
            <span>أقرب الدور المجاورة في نفس الصالة:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {nearbyPublishers.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectPublisher(n)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12.5px] bg-[#FAF8F4] border border-[#E4DFD5] hover:border-[#1E3A8A]/40 hover:bg-[#EEF2FA] rounded-lg text-[#1A1815] transition-colors"
              >
                <span className="font-mono text-[11.5px] font-semibold text-[#1E3A8A] tabular-nums" dir="ltr">
                  {n.boothCode}
                </span>
                <span className="max-w-[170px] truncate">{n.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
