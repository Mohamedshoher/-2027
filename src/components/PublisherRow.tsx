import React from 'react';
import { Bookmark, Check, MapPin } from 'lucide-react';
import { HALL_META, PublisherRecord } from '../data/types';

interface PublisherRowProps {
  publisher: PublisherRecord;
  isSelected: boolean;
  isSaved: boolean;
  isVisited: boolean;
  onSelect: (p: PublisherRecord) => void;
  onToggleSave: (id: string, e: React.MouseEvent) => void;
  query?: string;
}

export const PublisherRow: React.FC<PublisherRowProps> = ({
  publisher,
  isSelected,
  isSaved,
  isVisited,
  onSelect,
  onToggleSave,
}) => {
  const hall = HALL_META[publisher.hall - 1];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(publisher)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(publisher);
        }
      }}
      className={`group flex items-start justify-between gap-3 px-4 py-3.5 cursor-pointer transition-colors duration-150 border-b border-[#E8E3D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] ${
        isSelected
          ? 'bg-[#EEF2FA]'
          : 'bg-white hover:bg-[#FAF8F4]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3
            className={`text-[15px] font-semibold leading-snug ${
              isVisited ? 'text-[#6E685F] line-through decoration-[#A8A095]' : 'text-[#1A1815]'
            }`}
          >
            {publisher.name}
          </h3>
        </div>

        {/* Clean unboxed metadata separated by typographic dots */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#615B52]">
          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: hall?.accent || '#1E3A8A' }}>
            {hall?.label}
          </span>
          <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
          <span className="font-mono text-[12px] font-semibold text-[#1A1815] tabular-nums" dir="ltr">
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
          {publisher.shared && (
            <>
              <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
              <span className="text-[#78350F]">مشترك</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0 pt-0.5">
        {isVisited && (
          <span
            className="inline-flex items-center justify-center w-8 h-8 text-[#14532D]"
            title="تمت الزيارة"
            aria-label="تمت الزيارة"
          >
            <Check className="w-4 h-4" />
          </span>
        )}
        <button
          type="button"
          onClick={(e) => onToggleSave(publisher.id, e)}
          aria-label={isSaved ? 'إزالة من قائمة زيارتي' : 'إضافة إلى قائمة زيارتي'}
          title={isSaved ? 'إزالة من قائمة زيارتي' : 'إضافة إلى قائمة زيارتي'}
          className={`inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl sm:rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
            isSaved
              ? 'text-[#1E3A8A] bg-[#1E3A8A]/10 hover:bg-[#1E3A8A]/15'
              : 'text-[#8C8477] hover:text-[#1A1815] hover:bg-[#EFECE4]'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
        <span
          className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors duration-150 ${
            isSelected
              ? 'text-[#1E3A8A]'
              : 'text-[#A8A095] group-hover:text-[#1E3A8A]'
          }`}
          aria-hidden="true"
        >
          <MapPin className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
};
