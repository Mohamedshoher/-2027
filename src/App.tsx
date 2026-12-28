import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Grid2x2,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HallDropdown } from './components/HallDropdown';
import { HallMapViewer } from './components/HallMapViewer';
import { HallsOverview } from './components/HallsOverview';
import { PublisherDetailStrip } from './components/PublisherDetailStrip';
import { PublisherRow } from './components/PublisherRow';
import { QuickSearchModal } from './components/QuickSearchModal';
import { SavedListPanel } from './components/SavedListPanel';
import {
  ALL_COUNTRIES,
  ALL_SPECIALTIES,
  INDEXED_PUBLISHERS,
  PUBLISHERS,
  searchPublishers,
} from './data/publishers';
import { HALL_META, PublisherRecord } from './data/types';

type MainTab = 'search' | 'halls' | 'saved';
type MobilePane = 'list' | 'map';
type SortMode = 'relevance' | 'booth' | 'name' | 'area_desc';

const STORAGE_SAVED = 'cibf2027_saved_ids';
const STORAGE_VISITED = 'cibf2027_visited_ids';
const STORAGE_NOTES = 'cibf2027_notes';

function loadJsonSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function loadJsonRecord(key: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('search');
  const [mobilePane, setMobilePane] = useState<MobilePane>('list');
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);

  // Search & filter state
  const [query, setQuery] = useState('');
  const [selectedHall, setSelectedHall] = useState<number | 'all'>('all');
  const [selectedWing, setSelectedWing] = useState<string>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [onlyShared, setOnlyShared] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('relevance');
  const [showFilters, setShowFilters] = useState(false);

  // Selection & map state
  const [selectedPublisher, setSelectedPublisher] = useState<PublisherRecord | null>(
    () => PUBLISHERS.find((p) => p.hall === 1 && p.boothCode === 'B1') || PUBLISHERS[0] || null
  );
  const [mapHallId, setMapHallId] = useState<number>(1);

  // Persistent personal visit list
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadJsonSet(STORAGE_SAVED));
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => loadJsonSet(STORAGE_VISITED));
  const [notes, setNotes] = useState<Record<string, string>>(() => loadJsonRecord(STORAGE_NOTES));

  // Toast message
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcut "/" opens quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setIsQuickSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(Array.from(savedIds)));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VISITED, JSON.stringify(Array.from(visitedIds)));
    } catch {
      // ignore storage errors
    }
  }, [visitedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES, JSON.stringify(notes));
    } catch {
      // ignore storage errors
    }
  }, [notes]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  };

  // Wings available for current selected hall
  const availableWings = useMemo(() => {
    if (selectedHall === 'all') {
      return HALL_META.flatMap((h) => h.wings);
    }
    return HALL_META[selectedHall - 1]?.wings || [];
  }, [selectedHall]);

  // Keep wing valid when switching hall
  const handleSelectHallFilter = (hall: number | 'all', wing = 'all') => {
    setSelectedHall(hall);
    setSelectedWing(wing);
    if (hall !== 'all') {
      setMapHallId(hall);
    }
  };

  // Filtered + searched results
  const filteredResults = useMemo(() => {
    let base = INDEXED_PUBLISHERS;

    if (selectedHall !== 'all') {
      base = base.filter((i) => i.record.hall === selectedHall);
    }
    if (selectedWing !== 'all') {
      base = base.filter((i) => i.record.wing === selectedWing);
    }
    if (selectedCountry !== 'all') {
      if (selectedCountry === 'مصر') {
        base = base.filter((i) => !i.record.country || i.record.country.includes('مصر'));
      } else {
        base = base.filter((i) => i.record.country === selectedCountry);
      }
    }
    if (selectedSpecialty !== 'all') {
      base = base.filter((i) => i.record.specialty === selectedSpecialty);
    }
    if (onlyShared) {
      base = base.filter((i) => i.record.shared);
    }

    const searched = searchPublishers(base, query);
    const records = searched.map((i) => i.record);

    if (sortMode === 'booth') {
      return [...records].sort((a, b) => {
        if (a.hall !== b.hall) return a.hall - b.hall;
        if (a.wing !== b.wing) return a.wing.localeCompare(b.wing);
        return Number(a.boothNumber) - Number(b.boothNumber);
      });
    }
    if (sortMode === 'name') {
      return [...records].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    }
    if (sortMode === 'area_desc') {
      return [...records].sort((a, b) => b.area - a.area);
    }
    return records;
  }, [query, selectedHall, selectedWing, selectedCountry, selectedSpecialty, onlyShared, sortMode]);

  const [displayLimit, setDisplayLimit] = useState(120);
  useEffect(() => {
    setDisplayLimit(120);
  }, [query, selectedHall, selectedWing, selectedCountry, selectedSpecialty, onlyShared, sortMode]);

  const visibleResults = useMemo(
    () => filteredResults.slice(0, displayLimit),
    [filteredResults, displayLimit]
  );

  // Saved publishers
  const savedPublishers = useMemo(
    () => PUBLISHERS.filter((p) => savedIds.has(p.id)),
    [savedIds]
  );

  const savedInMapHall = useMemo(
    () => savedPublishers.filter((p) => p.hall === mapHallId),
    [savedPublishers, mapHallId]
  );

  // Shared booth partners of currently selected publisher
  const sharedPartners = useMemo(() => {
    if (!selectedPublisher) return [];
    return PUBLISHERS.filter(
      (p) =>
        p.hall === selectedPublisher.hall &&
        p.boothCode === selectedPublisher.boothCode &&
        p.id !== selectedPublisher.id
    );
  }, [selectedPublisher]);

  // Nearest neighboring publishers in the same hall
  const nearbyPublishers = useMemo(() => {
    if (!selectedPublisher || !selectedPublisher.coords) return [];
    const [sx, sy] = selectedPublisher.coords;
    const seen = new Set<string>([selectedPublisher.boothCode]);
    return PUBLISHERS.filter(
      (p) =>
        p.hall === selectedPublisher.hall &&
        p.coords &&
        p.boothCode !== selectedPublisher.boothCode
    )
      .map((p) => {
        const dx = p.coords![0] - sx;
        const dy = p.coords![1] - sy;
        return { p, dist: Math.hypot(dx, dy) };
      })
      .sort((a, b) => a.dist - b.dist)
      .filter(({ p }) => {
        if (seen.has(p.boothCode)) return false;
        seen.add(p.boothCode);
        return true;
      })
      .slice(0, 6)
      .map((x) => x.p);
  }, [selectedPublisher]);

  const handleSelectPublisher = (p: PublisherRecord, jumpMobileToMap = false) => {
    setSelectedPublisher(p);
    setMapHallId(p.hall);
    if (activeTab !== 'search') setActiveTab('search');
    if (jumpMobileToMap) {
      setMobilePane('map');
    }
  };

  const toggleSave = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        showToast('تمت الإزالة من قائمة زيارتي');
      } else {
        next.add(id);
        showToast('تمت الإضافة إلى قائمة زيارتي');
      }
      return next;
    });
  };

  const toggleVisited = (id: string) => {
    setVisitedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const updateNote = (id: string, note: string) => {
    setNotes((prev) => ({ ...prev, [id]: note }));
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedHall('all');
    setSelectedWing('all');
    setSelectedCountry('all');
    setSelectedSpecialty('all');
    setOnlyShared(false);
    setSortMode('relevance');
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedHall !== 'all' ||
    selectedWing !== 'all' ||
    selectedCountry !== 'all' ||
    selectedSpecialty !== 'all' ||
    onlyShared;

  const activeFilterCount =
    (selectedWing !== 'all' ? 1 : 0) +
    (selectedCountry !== 'all' ? 1 : 0) +
    (selectedSpecialty !== 'all' ? 1 : 0) +
    (onlyShared ? 1 : 0);

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast('تعذر النسخ التلقائي');
    }
  };

  const handleCopyLocation = (p: PublisherRecord) => {
    const line = `${p.name} — صالة ${p.hall}، جناح ${p.boothCode}${p.area > 0 ? ` (${p.area} م²)` : ''}`;
    copyText(line, 'تم نسخ موقع الدار');
  };

  const handleCopySavedSummary = () => {
    const lines = HALL_META.flatMap((h) => {
      const items = savedPublishers.filter((p) => p.hall === h.id);
      if (!items.length) return [];
      return [
        `--- ${h.label} ---`,
        ...items.map((p) => {
          const check = visitedIds.has(p.id) ? '[✓]' : '[ ]';
          const note = notes[p.id] ? ` — ملاحظة: ${notes[p.id]}` : '';
          return `${check} ${p.boothCode} | ${p.name}${note}`;
        }),
      ];
    });
    copyText(lines.join('\n'), 'تم نسخ خطة جولتك بالكامل');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1A1815]">
      {/* Sticky Top Bar with Halls Dropdown right at the top */}
      <header className="sticky top-0 z-30 h-14 bg-[#F8F6F1]/95 backdrop-blur-md border-b border-[#E4DFD5] no-print">
        <div className="max-w-[1600px] h-full mx-auto px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2.5 sm:gap-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('search');
              setMobilePane('list');
            }}
            className="text-[19px] sm:text-[22px] font-bold tracking-tight text-[#1A1815] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="sm:hidden">دليل المعرض</span>
            <span className="hidden sm:inline">دليل معرض الكتاب</span>
          </button>

          {/* Zone 2: Top Halls Dropdown (on all viewports) + Desktop Nav Links */}
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <HallDropdown
              value={selectedHall}
              onChange={(hall) => {
                handleSelectHallFilter(hall);
                if (activeTab === 'saved') setActiveTab('search');
              }}
              compact
            />

            <nav className="hidden md:flex items-center gap-5 text-[13.5px] font-medium" aria-label="التنقل الرئيسي">
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'search'
                    ? 'border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-transparent text-[#524C44] hover:text-[#1A1815]'
                }`}
              >
                البحث الشامل
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('halls')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'halls'
                    ? 'border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-transparent text-[#524C44] hover:text-[#1A1815]'
                }`}
              >
                دليل الصالات
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'saved'
                    ? 'border-[#1E3A8A] text-[#1E3A8A]'
                    : 'border-transparent text-[#524C44] hover:text-[#1A1815]'
                }`}
              >
                قائمة زيارتي
              </button>
            </nav>
          </div>

          {/* Zone 3: Saved list action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              aria-label={`قائمتي (${savedIds.size})`}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 h-9 text-[12.5px] font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                activeTab === 'saved'
                  ? 'bg-[#1A1815] text-white'
                  : 'bg-[#1E3A8A] text-white hover:bg-[#172F73]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={savedIds.size > 0 ? 'currentColor' : 'none'} />
              <span className="hidden sm:inline">قائمتي</span>
              <span>({savedIds.size})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile View Switcher (List | Map | Halls) — harmonious, spacious, uncrowded */}
      <div className="md:hidden px-3 pt-2.5 no-print">
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE4D8] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab('search');
              setMobilePane('list');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-semibold rounded-lg transition-all duration-150 ${
              activeTab === 'search' && mobilePane === 'list'
                ? 'bg-white text-[#1A1815] shadow-sm'
                : 'text-[#5A544C]'
            }`}
          >
            <List className="w-4 h-4" />
            <span>النتائج</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('search');
              setMobilePane('map');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-semibold rounded-lg transition-all duration-150 ${
              activeTab === 'search' && mobilePane === 'map'
                ? 'bg-white text-[#1A1815] shadow-sm'
                : 'text-[#5A544C]'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>الخريطة</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('halls')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-semibold rounded-lg transition-all duration-150 ${
              activeTab === 'halls'
                ? 'bg-white text-[#1A1815] shadow-sm'
                : 'text-[#5A544C]'
            }`}
          >
            <Grid2x2 className="w-4 h-4" />
            <span>الصالات</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6 pt-3 pb-24 lg:py-4">
        {activeTab === 'search' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-5.5rem)]">
            {/* Right Column (RTL Start): Clean Publisher Directory */}
            <section
              aria-label="البحث عن دور النشر"
              className={`lg:col-span-5 xl:col-span-4 flex flex-col bg-white border border-[#E4DFD5] rounded-2xl lg:rounded-xl overflow-hidden lg:h-full ${
                mobilePane === 'map' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {/* Compact inline search & filter bar */}
              <div className="p-3 sm:p-3.5 border-b border-[#E4DFD5] bg-[#FAF8F4]">
                <div className="relative">
                  <Search className="w-4.5 h-4.5 text-[#7A7266] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ابحث بالاسم، كود الجناح (B16)، أو الدولة..."
                    aria-label="البحث الشامل عن دار نشر أو جناح"
                    className="w-full h-11 pr-10 pl-9 text-[14.5px] bg-white border border-[#D9D3C7] rounded-xl text-[#1A1815] placeholder:text-[#8C8477] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="مسح البحث"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C8477] hover:text-[#1A1815] rounded-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Summary count + compact filter trigger */}
                <div className="mt-2.5 flex items-center justify-between gap-2 text-[12.5px] text-[#615B52]">
                  <span className="tabular-nums truncate">
                    <strong className="font-semibold text-[#1A1815]">{filteredResults.length}</strong> نتيجة
                    {selectedHall !== 'all' && ` · صالة ${selectedHall}`}
                    {selectedWing !== 'all' && ` · جناح ${selectedWing}`}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-[#9A3412] hover:underline font-medium"
                      >
                        مسح
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                        showFilters || activeFilterCount > 0
                          ? 'bg-[#EEF2FA] text-[#1E3A8A]'
                          : 'bg-white border border-[#E4DFD5] text-[#524C44] hover:bg-[#ECE7DC]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>تصفية{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                    </button>
                  </div>
                </div>

                {/* Expandable secondary filters */}
                {showFilters && (
                  <div className="mt-3 pt-3 border-t border-[#E4DFD5] grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11.5px] text-[#615B52] mb-1">الجناح</label>
                      <select
                        value={selectedWing}
                        onChange={(e) => setSelectedWing(e.target.value)}
                        className="w-full h-10 px-2.5 text-[13px] bg-white border border-[#D9D3C7] rounded-xl focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="all">كل الأجنحة</option>
                        {availableWings.map((w) => (
                          <option key={w} value={w}>
                            جناح {w}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11.5px] text-[#615B52] mb-1">الدولة</label>
                      <select
                        value={selectedCountry}
                        onChange={(e) => setSelectedCountry(e.target.value)}
                        className="w-full h-10 px-2.5 text-[13px] bg-white border border-[#D9D3C7] rounded-xl focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="all">كل الدول</option>
                        <option value="مصر">مصر</option>
                        {ALL_COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11.5px] text-[#615B52] mb-1">التخصص</label>
                      <select
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                        className="w-full h-10 px-2.5 text-[13px] bg-white border border-[#D9D3C7] rounded-xl focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="all">كل التخصصات</option>
                        {ALL_SPECIALTIES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11.5px] text-[#615B52] mb-1">الترتيب</label>
                      <select
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                        className="w-full h-10 px-2.5 text-[13px] bg-white border border-[#D9D3C7] rounded-xl focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="relevance">الأكثر مطابقة</option>
                        <option value="booth">رقم الصالة والجناح</option>
                        <option value="name">أبجدياً</option>
                        <option value="area_desc">الأكبر مساحة</option>
                      </select>
                    </div>

                    <label className="col-span-2 flex items-center gap-2 pt-1 text-[13px] text-[#4A443C] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyShared}
                        onChange={(e) => setOnlyShared(e.target.checked)}
                        className="w-4 h-4 rounded border-[#C7C0B3] text-[#1E3A8A] focus:ring-[#1E3A8A]"
                      />
                      <span>عرض الأجنحة المشتركة فقط</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Scrollable results list */}
              <div className="flex-1 overflow-y-auto subtle-scroll min-h-[300px]">
                {visibleResults.length > 0 ? (
                  <>
                    {visibleResults.map((p) => (
                      <PublisherRow
                        key={p.id}
                        publisher={p}
                        isSelected={selectedPublisher?.id === p.id}
                        isSaved={savedIds.has(p.id)}
                        isVisited={visitedIds.has(p.id)}
                        onSelect={(rec) => handleSelectPublisher(rec, true)}
                        onToggleSave={toggleSave}
                        query={query}
                      />
                    ))}

                    {filteredResults.length > displayLimit && (
                      <div className="p-4 text-center bg-[#FAF8F4]">
                        <button
                          type="button"
                          onClick={() => setDisplayLimit((prev) => prev + 180)}
                          className="px-4 py-2.5 text-[13px] font-medium text-[#1E3A8A] bg-white border border-[#D9D3C7] hover:bg-[#EEF2FA] rounded-xl transition-colors tabular-nums"
                        >
                          عرض المزيد ({filteredResults.length - displayLimit} متبقية)
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-10 text-center">
                    <p className="text-[15px] font-semibold text-[#1A1815]">
                      لا توجد نتائج مطابقة
                    </p>
                    <p className="mt-1.5 text-[13px] text-[#615B52]">
                      جرّب البحث بجزء من اسم الدار أو رقم الجناح فقط مثل A14 أو B16
                    </p>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 px-4 py-2.5 text-[13px] font-medium text-white bg-[#1E3A8A] hover:bg-[#172F73] rounded-xl transition-colors"
                    >
                      عرض جميع الدور
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Left Column (RTL End): Live Interactive Hall Map + Booth Details */}
            <section
              aria-label="خريطة الصالة وتفاصيل الجناح"
              className={`lg:col-span-7 xl:col-span-8 flex flex-col lg:h-full min-h-0 ${
                mobilePane === 'list' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="flex-1 min-h-[58vh] lg:min-h-0">
                <HallMapViewer
                  hallId={mapHallId}
                  onChangeHall={(hId) => {
                    setMapHallId(hId);
                    setSelectedHall(hId);
                    setSelectedWing('all');
                  }}
                  selectedPublisher={selectedPublisher}
                  savedInHall={savedInMapHall}
                  onSelectPublisher={(rec) => handleSelectPublisher(rec, false)}
                />
              </div>

              {selectedPublisher && (
                <PublisherDetailStrip
                  publisher={selectedPublisher}
                  sharedPartners={sharedPartners}
                  nearbyPublishers={nearbyPublishers}
                  isSaved={savedIds.has(selectedPublisher.id)}
                  isVisited={visitedIds.has(selectedPublisher.id)}
                  onToggleSave={toggleSave}
                  onToggleVisited={toggleVisited}
                  onCopyLocation={handleCopyLocation}
                  onSelectPublisher={(rec) => handleSelectPublisher(rec, false)}
                />
              )}
            </section>
          </div>
        )}

        {activeTab === 'halls' && (
          <HallsOverview
            onSelectHall={(hallId, wing) => {
              handleSelectHallFilter(hallId, wing || 'all');
              setActiveTab('search');
              setMobilePane('list');
            }}
            onOpenHallMap={(hallId) => {
              setMapHallId(hallId);
              setSelectedHall(hallId);
              setSelectedWing('all');
              setActiveTab('search');
              setMobilePane('map');
            }}
          />
        )}

        {activeTab === 'saved' && (
          <SavedListPanel
            savedPublishers={savedPublishers}
            visitedIds={visitedIds}
            notes={notes}
            onToggleVisited={toggleVisited}
            onUpdateNote={updateNote}
            onRemoveSaved={(id) => toggleSave(id)}
            onClearAll={() => {
              setSavedIds(new Set());
              setVisitedIds(new Set());
              setNotes({});
              showToast('تم مسح القائمة');
            }}
            onLocateOnMap={(p) => handleSelectPublisher(p, true)}
            onCopySummary={handleCopySavedSummary}
          />
        )}
      </main>

      {/* Floating Search Icon Button (FAB) */}
      <button
        type="button"
        onClick={() => setIsQuickSearchOpen(true)}
        aria-label="فتح البحث السريع"
        title="بحث سريع (اضغط /)"
        className="fixed bottom-5 left-5 z-40 inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#1E3A8A] hover:bg-[#172F73] active:scale-95 text-white shadow-[0_10px_28px_rgba(30,58,138,0.38)] ring-2 ring-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1E3A8A]/40 no-print"
      >
        <Search className="w-6 h-6" />
      </button>

      {/* Quick Search Floating Bottom Sheet / Modal */}
      <QuickSearchModal
        open={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        query={query}
        onQueryChange={setQuery}
        selectedHall={selectedHall}
        onHallChange={(hall) => {
          handleSelectHallFilter(hall);
          if (activeTab !== 'search') setActiveTab('search');
        }}
        onPickPublisher={(p) => handleSelectPublisher(p, true)}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-22 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#1A1815] text-white text-[13px] font-medium shadow-lg no-print whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
