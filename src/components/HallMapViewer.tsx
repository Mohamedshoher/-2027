import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { HALL_META, PublisherRecord } from '../data/types';

interface HallMapViewerProps {
  hallId: number;
  onChangeHall: (hallId: number) => void;
  selectedPublisher: PublisherRecord | null;
  savedInHall: PublisherRecord[];
  onSelectPublisher: (p: PublisherRecord) => void;
  compact?: boolean;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4.2;

export const HallMapViewer: React.FC<HallMapViewerProps> = ({
  hallId,
  onChangeHall,
  selectedPublisher,
  savedInHall,
  onSelectPublisher,
}) => {
  const hall = HALL_META[hallId - 1] || HALL_META[0];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const selectedInThisHall =
    selectedPublisher && selectedPublisher.hall === hallId && selectedPublisher.coords
      ? selectedPublisher
      : null;

  // Deduplicate saved pins by boothCode so shared booths render cleanly
  const uniqueSavedPins = useMemo(() => {
    const map = new Map<string, PublisherRecord>();
    for (const p of savedInHall) {
      if (!p.coords) continue;
      if (selectedInThisHall && p.boothCode === selectedInThisHall.boothCode) continue;
      if (!map.has(p.boothCode)) {
        map.set(p.boothCode, p);
      }
    }
    return Array.from(map.values());
  }, [savedInHall, selectedInThisHall]);

  const centerOnCoords = (coords: [number, number], targetScale = 2.4) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Image fills container at scale=1 using object-contain inside aspect box;
    // our wrapper matches image natural aspect ratio (A3: 2105 / 2976)
    const fx = (coords[0] - 50) / 100;
    const fy = (coords[1] - 50) / 100;
    setScale(targetScale);
    setOffset({
      x: -fx * rect.width * targetScale,
      y: -fy * rect.height * targetScale,
    });
  };

  const resetView = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  // Reset image status when hall changes
  useEffect(() => {
    setImgError(false);
    setImgLoaded(false);
    resetView();
  }, [hallId]);

  // Auto-focus selected booth whenever it changes
  useEffect(() => {
    if (selectedInThisHall && selectedInThisHall.coords) {
      const timer = window.setTimeout(() => {
        centerOnCoords(selectedInThisHall.coords!, 2.35);
      }, 60);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedInThisHall?.id, hallId]);

  const handleZoom = (delta: number) => {
    setScale((prev) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(prev + delta).toFixed(2)));
      if (next === 1) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    handleZoom(delta);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div className="flex flex-col h-full bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
      {/* Top map toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#E4DFD5] bg-[#FAF8F4]">
        <div className="flex items-center gap-1 overflow-x-auto subtle-scroll py-0.5">
          {HALL_META.map((h) => {
            const active = h.id === hallId;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onChangeHall(h.id)}
                className={`px-2.5 py-1.5 text-[12.5px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                  active
                    ? 'bg-[#1A1815] text-white'
                    : 'text-[#524C44] hover:bg-[#ECE7DC] hover:text-[#1A1815]'
                }`}
              >
                صالة {h.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {selectedInThisHall && (
            <button
              type="button"
              onClick={() =>
                selectedInThisHall.coords && centerOnCoords(selectedInThisHall.coords, 2.6)
              }
              title="التركيز على الجناح المحدد"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#1E3A8A] bg-[#EEF2FA] hover:bg-[#E1E8F7] rounded-lg whitespace-nowrap transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{selectedInThisHall.boothCode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleZoom(-0.4)}
            disabled={scale <= MIN_SCALE}
            aria-label="تصغير الخريطة"
            title="تصغير"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#4A443C] hover:bg-[#ECE7DC] disabled:opacity-35 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="min-w-[38px] text-center font-mono text-[11.5px] text-[#615B52] tabular-nums" dir="ltr">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoom(0.4)}
            disabled={scale >= MAX_SCALE}
            aria-label="تكبير الخريطة"
            title="تكبير"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#4A443C] hover:bg-[#ECE7DC] disabled:opacity-35 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="إعادة ضبط الخريطة"
            title="إعادة ضبط العرض"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#4A443C] hover:bg-[#ECE7DC] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <a
            href={hall.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="تحميل ملف تسكين الصالة PDF"
            aria-label="تحميل ملف تسكين الصالة PDF"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#4A443C] hover:bg-[#ECE7DC] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Interactive pan/zoom canvas */}
      <div
        className={`relative flex-1 min-h-[380px] overflow-hidden bg-[#F1EEE7] flex items-center justify-center select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          ref={containerRef}
          className="relative h-full max-w-full"
          style={{
            aspectRatio: '2105 / 2976',
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {!imgError ? (
            <img
              src={hall.mapUrl}
              alt={`خريطة ${hall.label} - معرض القاهرة الدولي للكتاب 2027`}
              draggable={false}
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className="w-full h-full block pointer-events-none"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[#F4F1EA] text-[#615B52]">
              <MapPin className="w-8 h-8 text-[#9E9689]" />
              <p className="text-sm font-medium">تعذر عرض صورة خريطة {hall.label}</p>
              <a
                href={hall.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg"
              >
                فتح ملف الصالة PDF
              </a>
            </div>
          )}

          {/* Saved booths pins in this hall */}
          {imgLoaded &&
            uniqueSavedPins.map((p) => {
              if (!p.coords) return null;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPublisher(p);
                  }}
                  style={{
                    left: `${p.coords[0]}%`,
                    top: `${p.coords[1]}%`,
                    transform: `translate(-50%, -50%) scale(${Math.min(1, 1.3 / scale)})`,
                  }}
                  title={`${p.boothCode} - ${p.name}`}
                  aria-label={`${p.boothCode} - ${p.name}`}
                  className="absolute z-10 flex items-center justify-center w-5 h-5 rounded-full bg-[#14532D] text-white shadow-md ring-2 ring-white hover:scale-125 transition-transform"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </button>
              );
            })}

          {/* Active selected booth pin */}
          {imgLoaded && selectedInThisHall && selectedInThisHall.coords && (
            <div
              className="absolute z-20 pointer-events-none"
              style={{
                left: `${selectedInThisHall.coords[0]}%`,
                top: `${selectedInThisHall.coords[1]}%`,
              }}
            >
              {/* Soft expanding ring */}
              <span
                className="absolute w-7 h-7 rounded-full bg-[#DC2626] animate-pin-pulse"
                style={{ left: 0, top: 0, transform: 'translate(-50%, -50%)' }}
              />
              {/* Pin dot + counter-scaled label so it remains sharp at every zoom */}
              <div
                style={{
                  transform: `translate(-50%, -50%) scale(${Math.max(0.42, 1.05 / scale)})`,
                }}
              >
                <div className="relative flex flex-col items-center">
                  <div className="mb-1 px-2.5 py-1 rounded-md bg-[#1A1815] text-white shadow-lg whitespace-nowrap flex items-center gap-1.5 text-[11px] font-medium">
                    <span className="font-mono font-semibold text-[#FDE68A]" dir="ltr">
                      {selectedInThisHall.boothCode}
                    </span>
                    <span className="max-w-[140px] truncate">{selectedInThisHall.name}</span>
                  </div>
                  <div className="w-4 h-4 rounded-full bg-[#DC2626] ring-[2.5px] ring-white shadow-md" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quiet helper hint */}
        {!selectedInThisHall && imgLoaded && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-[#1A1815]/85 text-white text-[12px] pointer-events-none whitespace-nowrap">
            اختر أي دار نشر لتحديد مكانها على خريطة {hall.label}
          </div>
        )}
      </div>

      {/* Quiet map footer caption */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 border-t border-[#E4DFD5] bg-[#FAF8F4] text-[12px] text-[#615B52]">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span className="font-medium text-[#1A1815]">{hall.label}</span>
          <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
          <span className="truncate">{hall.description}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0 tabular-nums">
          <span>الأجنحة: <span className="font-mono text-[#1A1815]" dir="ltr">{hall.wings.join(' · ')}</span></span>
          {uniqueSavedPins.length > 0 && (
            <>
              <span aria-hidden="true" className="text-[#C7C0B3]">·</span>
              <span className="text-[#14532D] font-medium">{uniqueSavedPins.length} محفوظة هنا</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
