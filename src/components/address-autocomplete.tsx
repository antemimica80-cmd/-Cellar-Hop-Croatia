"use client";

import { useEffect, useRef, useState } from "react";

type Hit = { label: string; place: string; lat: number; lng: number };

// Photon (komoot) is a free OpenStreetMap geocoder built for search-as-you-type.
// Results are limited to Croatia. Only the address text leaves the browser.
const PHOTON = "https://photon.komoot.io/api/";
const CROATIA_BBOX = "13.2,42.3,19.5,46.6";

function toHit(f: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }): Hit | null {
  const p = f.properties;
  if (p.countrycode && p.countrycode !== "HR") return null;
  const street = [p.street ?? (p.type === "house" ? p.name : undefined), p.housenumber].filter(Boolean).join(" ");
  const place = p.city ?? p.town ?? p.village ?? p.district ?? p.county ?? p.name ?? "";
  const head = street || p.name || "";
  const label = [head, [p.postcode, place].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  if (!label) return null;
  return { label, place: place || head, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
}

/**
 * Address field that suggests real addresses while the winemaker types.
 * Picking one fills hidden address, place, lat and lng fields for the form.
 */
export function AddressAutocomplete({
  defaultAddress,
  defaultPlace,
  defaultLat,
  defaultLng,
}: {
  defaultAddress: string;
  defaultPlace: string;
  defaultLat: number | null;
  defaultLng: number | null;
}) {
  const [text, setText] = useState(defaultAddress);
  const [picked, setPicked] = useState<Hit | null>(
    defaultLat != null && defaultLng != null ? { label: defaultAddress, place: defaultPlace, lat: defaultLat, lng: defaultLng } : null,
  );
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = useRef("");

  useEffect(() => {
    const q = text.trim();
    if (q.length < 3 || q === picked?.label) return;
    query.current = q;
    const timer = setTimeout(async () => {
      try {
        const url = `${PHOTON}?q=${encodeURIComponent(q)}&limit=6&bbox=${CROATIA_BBOX}`;
        const res = await fetch(url);
        const json = await res.json();
        if (query.current !== q) return; // a newer search is running
        const list = (json.features ?? []).map(toHit).filter(Boolean) as Hit[];
        setHits(list);
        setActive(0);
        setOpen(list.length > 0);
      } catch {
        setHits([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [text, picked]);

  const choose = (h: Hit) => {
    setPicked(h);
    setText(h.label);
    setOpen(false);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-semibold" htmlFor="address-search">
        Adresa vinarije
      </label>
      <input
        id="address-search"
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="address-hits"
        aria-autocomplete="list"
        value={text}
        placeholder="Počnite pisati, npr. Potomje 12"
        onChange={(e) => {
          setText(e.target.value);
          setPicked(null);
        }}
        onFocus={() => hits.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, hits.length - 1));
          else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          else if (e.key === "Enter") {
            e.preventDefault();
            choose(hits[active]);
          } else if (e.key === "Escape") setOpen(false);
          else return;
          e.preventDefault();
        }}
        className="mt-1.5 w-full rounded-2xl border border-line bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-wine-light focus:ring-4 focus:ring-wine/10"
      />
      {open && (
        <ul id="address-hits" role="listbox" className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          {hits.map((h, i) => (
            <li
              key={`${h.label}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(h);
              }}
              className={`cursor-pointer px-4 py-3 text-sm ${i === active ? "bg-panel" : ""}`}
            >
              <span aria-hidden="true">📍 </span>
              {h.label}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1.5 text-xs text-muted">
        {picked ? "✓ Adresa je pronađena na karti." : "Odaberite adresu s popisa da je smjestimo na kartu."} Gosti vide samo
        mjesto; točnu adresu dobivaju tek uz plaćenu rezervaciju.
      </p>
      <input type="hidden" name="address" value={picked?.label ?? text} />
      <input type="hidden" name="place" value={picked?.place ?? ""} />
      <input type="hidden" name="lat" value={picked?.lat ?? ""} />
      <input type="hidden" name="lng" value={picked?.lng ?? ""} />
    </div>
  );
}
