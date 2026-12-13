"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export type MapPin = { key: string; lat: number; lng: number; label: string; sub?: string; href?: string };

/**
 * OpenStreetMap via Leaflet. Pins sit on the winery's approximate position only;
 * the exact address stays hidden until a booking is paid.
 */
export function WineryMap({
  pins,
  center,
  zoom = 7,
  className = "h-80",
  circleKm,
}: {
  pins: MapPin[];
  center?: [number, number];
  zoom?: number;
  className?: string;
  circleKm?: number; // draw an approximate-area circle around the single pin
}) {
  const el = useRef<HTMLDivElement>(null);
  const pinsKey = JSON.stringify(pins);
  const centerKey = center ? center.join(",") : "";

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current) return;
      const center = centerKey ? (centerKey.split(",").map(Number) as [number, number]) : undefined;
      map = L.map(el.current, { scrollWheelZoom: false }).setView(center ?? [44.6, 16.3], zoom);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const icon = L.divIcon({
        className: "",
        html: '<span style="display:block;width:18px;height:18px;border-radius:50%;background:#5a1230;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const parsed: MapPin[] = JSON.parse(pinsKey);
      const bounds: [number, number][] = [];
      for (const p of parsed) {
        if (circleKm) {
          L.circle([p.lat, p.lng], { radius: circleKm * 1000, color: "#5a1230", weight: 1, fillOpacity: 0.15 }).addTo(map);
        } else {
          const marker = L.marker([p.lat, p.lng], { icon, title: p.label }).addTo(map);
          const box = document.createElement("div");
          const title = document.createElement(p.href ? "a" : "strong");
          title.textContent = p.label;
          if (p.href) (title as HTMLAnchorElement).href = p.href;
          title.style.fontWeight = "600";
          box.append(title);
          if (p.sub) {
            const sub = document.createElement("div");
            sub.textContent = p.sub;
            box.append(sub);
          }
          marker.bindPopup(box);
        }
        bounds.push([p.lat, p.lng]);
      }
      if (!center && bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 11 });
      else if (!center && bounds.length === 1) map.setView(bounds[0], circleKm ? 11 : 10);
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pinsKey, centerKey, zoom, circleKm]);

  return <div ref={el} className={`z-0 w-full overflow-hidden rounded-2xl border border-line ${className}`} />;
}
