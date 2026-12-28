import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HallMapViewer } from './components/HallMapViewer';
import { HallsOverview } from './components/HallsOverview';
import { PublisherDetailStrip } from './components/PublisherDetailStrip';
import { PublisherRow } from './components/PublisherRow';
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

  // Keyboard shortcut "/" to focus search immediately
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setActiveTab('search');
        window.setTimeout(() => searchInputRef.current?.focus(), 30);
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

  // Display capped slice for smooth scrolling, with instant "load all"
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
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#E4DFD5] no-print">
        <div className="max-w-[1600px] h-full mx-auto px-4 lg:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className="text-xl sm:text-[22px] font-bold tracking-tight text-[#1A1815] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            دليل معرض الكتاب
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-[13.5px] font-medium" aria-label="التنقل الرئيسي">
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
              className={`hidden sm:inline-block py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'saved'
                  ? 'border-[#1E3A8A] text-[#1E3A8A]'
                  : 'border-transparent text-[#524C44] hover:text-[#1A1815]'
              }`}
            >
              قائمة زيارتي
            </button>
          </nav>

          {/* Zone 3: One primary action button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-white bg-[#1E3A8A] hover:bg-[#172F73] rounded-lg whitespace-nowrap shrink-0 transition-colors tabular-nums"
            >
              <Bookmark className="w-3.5 h-3.5" fill={savedIds.size > 0 ? 'currentColor' : 'none'} />
              <span>قائمتي ({savedIds.size})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6 py-4">
        {activeTab === 'search' && (
          <>
            {/* Mobile compact pane switcher (List vs Map) */}
            <div className="flex lg:hidden items-center gap-1 p-1 mb-3 bg-[#ECE7DC] rounded-lg">
              <button
                type="button"
                onClick={() => setMobilePane('list')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium rounded-md transition-colors ${
                  mobilePane === 'list'
                    ? 'bg-white text-[#1A1815] shadow-sm'
                    : 'text-[#524C44]'
                }`}
              >
                <List className="w-4 h-4" />
                <span>النتائج ({filteredResults.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('map')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium rounded-md transition-colors ${
                  mobilePane === 'map'
                    ? 'bg-white text-[#1A1815] shadow-sm'
                    : 'text-[#524C44]'
                }`}
              >
                <MapIcon className="w-4 h-4" />
                <span>الخريطة {selectedPublisher ? `(${selectedPublisher.boothCode})` : ''}</span>
              </button>
            </div>

            {/* Desktop 2-column Split Workspace (Directory | Live Interactive Map) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-5.5rem)]">
              {/* Right Column (RTL Start): Search & Publisher Directory */}
              <section
                aria-label="البحث عن دور النشر"
                className={`lg:col-span-5 xl:col-span-4 flex flex-col bg-white border border-[#E4DFD5] rounded-xl overflow-hidden lg:h-full ${
                  mobilePane === 'map' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                {/* Search input & primary hall filter */}
                <div className="p-3.5 border-b border-[#E4DFD5] bg-[#FAF8F4]">
                  <div className="relative">
                    <Search className="w-4.5 h-4.5 text-[#7A7266] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="ابحث باسم الدار، رقم الجناح (B16)، الدولة، أو التخصص..."
                      aria-label="البحث الشامل عن دار نشر أو جناح"
                      className="w-full h-11 pr-10 pl-9 text-[14.5px] bg-white border border-[#D9D3C7] rounded-lg text-[#1A1815] placeholder:text-[#8C8477] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="مسح البحث"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C8477] hover:text-[#1A1815] rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Quick hall selector segmented bar */}
                  <div className="mt-2.5 flex items-center gap-1 overflow-x-auto subtle-scroll pb-0.5">
                    <button
                      type="button"
                      onClick={() => handleSelectHallFilter('all')}
                      className={`px-2.5 py-1.5 text-[12.5px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                        selectedHall === 'all'
                          ? 'bg-[#1E3A8A] text-white'
                          : 'bg-white border border-[#E4DFD5] text-[#4A443C] hover:bg-[#EFECE4]'
                      }`}
                    >
                      كل الصالات
                    </button>
                    {HALL_META.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => handleSelectHallFilter(h.id)}
                        className={`px-2.5 py-1.5 text-[12.5px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                          selectedHall === h.id
                            ? 'bg-[#1A1815] text-white'
                            : 'bg-white border border-[#E4DFD5] text-[#4A443C] hover:bg-[#EFECE4]'
                        }`}
                      >
                        صالة {h.shortLabel}
                      </button>
                    ))}
                  </div>

                  {/* Results count + Advanced filter toggle */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[12.5px] text-[#615B52]">
                    <span className="tabular-nums">
                      <strong className="font-semibold text-[#1A1815]">{filteredResults.length}</strong> نتيجة من أصل {PUBLISHERS.length}
                    </span>

                    <div className="flex items-center gap-2">
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="text-[#9A3412] hover:underline font-medium"
                        >
                          إعادة ضبط
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowFilters((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium transition-colors ${
                          showFilters || activeFilterCount > 0
                            ? 'bg-[#EEF2FA] text-[#1E3A8A]'
                            : 'text-[#524C44] hover:bg-[#ECE7DC]'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>تصفية{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                      </button>
                    </div>
                  </div>

                  {/* Expandable secondary filters */}
                  {showFilters && (
                    <div className="mt-3 pt-3 border-t border-[#E4DFD5] grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11.5px] text-[#615B52] mb-1">الجناح</label>
                        <select
                          value={selectedWing}
                          onChange={(e) => setSelectedWing(e.target.value)}
                          className="w-full h-9 px-2 text-[12.5px] bg-white border border-[#D9D3C7] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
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
                          className="w-full h-9 px-2 text-[12.5px] bg-white border border-[#D9D3C7] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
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
                          className="w-full h-9 px-2 text-[12.5px] bg-white border border-[#D9D3C7] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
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
                          className="w-full h-9 px-2 text-[12.5px] bg-white border border-[#D9D3C7] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                        >
                          <option value="relevance">الأكثر مطابقة</option>
                          <option value="booth">رقم الصالة والجناح</option>
                          <option value="name">أبجدياً</option>
                          <option value="area_desc">الأكبر مساحة</option>
                        </select>
                      </div>

                      <label className="col-span-2 flex items-center gap-2 pt-1 text-[12.5px] text-[#4A443C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={onlyShared}
                          onChange={(e) => setOnlyShared(e.target.checked)}
                          className="rounded border-[#C7C0B3] text-[#1E3A8A] focus:ring-[#1E3A8A]"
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
                            className="px-4 py-2 text-[13px] font-medium text-[#1E3A8A] bg-white border border-[#D9D3C7] hover:bg-[#EEF2FA] rounded-lg transition-colors tabular-nums"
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
                        className="mt-4 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A8A] hover:bg-[#172F73] rounded-lg transition-colors"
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
                <div className="flex-1 min-h-[420px] lg:min-h-0">
                  <HallMapViewer
                    hallId={mapHallId}
                    onChangeHall={(hId) => setMapHallId(hId)}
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
          </>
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

      {/* Subtle Toast Notification (never uses window.alert) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1A1815] text-white text-[13px] font-medium shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
