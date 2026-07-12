'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DUBAI_LOCATIONS, getLocationById, searchLocations, type DubaiLocation } from '@/lib/data/dubai-locations';

/**
 * Searchable Dubai community selector — ARIA 1.2 combobox pattern:
 * role="combobox" input controlling a role="listbox" popup, keyboard
 * navigation via aria-activedescendant (focus never leaves the input),
 * results grouped by zone. Selection advances the flow.
 */
export function LocationSelect({
  id,
  value,
  onSelect,
}: {
  id: string;
  value: string;
  onSelect: (locationId: string) => void;
}) {
  const selected = getLocationById(value);
  const [query, setQuery] = useState(selected?.name ?? '');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => searchLocations(query), [query]);

  const grouped = useMemo(() => {
    const zones = new Map<string, DubaiLocation[]>();
    for (const loc of results) {
      const list = zones.get(loc.zone) ?? [];
      list.push(loc);
      zones.set(loc.zone, list);
    }
    return zones;
  }, [results]);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 380);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep the active option in view while arrowing.
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector('[data-active="true"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  function choose(loc: DubaiLocation) {
    setQuery(loc.name);
    setOpen(false);
    onSelect(loc.id);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      e.preventDefault();
      return;
    }
    if (!open) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Enter': {
        e.preventDefault();
        const loc = results[activeIndex];
        if (loc) choose(loc);
        break;
      }
      case 'Escape':
        setOpen(false);
        break;
    }
  }

  const activeId = results[activeIndex] ? `${id}-opt-${results[activeIndex].id}` : undefined;

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Property location
      </label>
      <div className="flex items-center gap-3 border-b-2 border-ink-700 pb-3 transition-colors duration-200 ease-premium focus-within:border-azure-400">
        <SearchIcon />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-activedescendant={open ? activeId : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-transparent text-title text-ink-50 placeholder:text-ink-600 focus:outline-none caret-azure-400"
          placeholder="Search Dubai communities…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </div>

      {open ? (
        <ul
          ref={listRef}
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Dubai communities"
          className="absolute z-20 mt-3 max-h-72 w-full overflow-y-auto rounded-card glass p-2 shadow-float"
        >
          {results.length === 0 ? (
            <li className="px-3 py-4 text-small text-ink-400" role="presentation">
              No community matches “{query}”. Try a shorter search — {DUBAI_LOCATIONS.length} Dubai communities are available.
            </li>
          ) : (
            Array.from(grouped.entries()).map(([zone, locs]) => (
              <li key={zone} role="presentation">
                <p className="px-3 pb-1 pt-3 font-mono text-caption uppercase tracking-widest text-ink-500">
                  {zone}
                </p>
                <ul role="presentation">
                  {locs.map((loc) => {
                    const index = results.indexOf(loc);
                    const active = index === activeIndex;
                    return (
                      <li
                        key={loc.id}
                        id={`${id}-opt-${loc.id}`}
                        role="option"
                        aria-selected={loc.id === value}
                        data-active={active}
                        className={`cursor-pointer rounded-lg px-3 py-2.5 text-body transition-colors duration-100 ${
                          active ? 'bg-azure-500/15 text-ink-50' : 'text-ink-200 hover:bg-ink-800'
                        }`}
                        onMouseEnter={() => setActiveIndex(index)}
                        onMouseDown={(e) => e.preventDefault() /* keep input focus */}
                        onClick={() => choose(loc)}
                      >
                        {loc.name}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0 text-ink-400">
      <circle cx="9" cy="9" r="5.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="m13.5 13.5 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
