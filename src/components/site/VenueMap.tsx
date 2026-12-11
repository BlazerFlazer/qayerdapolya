import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import type { PublicVenue } from "@/lib/public.functions";

type LeafletModule = typeof import("leaflet");

const TILE_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

type Props = {
  venues: PublicVenue[];
  className?: string;
  /** Fixed center/zoom (single-venue mode). Otherwise fits bounds to all markers. */
  center?: [number, number];
  zoom?: number;
  interactivePopups?: boolean;
};

export function VenueMap({ venues, className, center, zoom, interactivePopups = true }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LayerGroup | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: center ?? [41.31, 69.28],
        zoom: zoom ?? 12,
        scrollWheelZoom: true,
        zoomControl: true,
      });
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
      mapRef.current = map;
      markersRef.current = L.layerGroup().addTo(map);
      renderMarkers(L);
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      if (!mapRef.current) return;
      const L = (await import("leaflet")).default;
      renderMarkers(L);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venues]);

  function renderMarkers(L: LeafletModule) {
    const group = markersRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    const points: [number, number][] = [];
    for (const v of venues) {
      if (v.latitude == null || v.longitude == null) continue;
      points.push([v.latitude, v.longitude]);
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:34px;height:34px;border-radius:50%;background:white;border:2px solid ${
          v.category === "football" ? "#059669" : "#ea580c"
        };box-shadow:0 2px 6px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:17px;">${
          v.category === "football" ? "⚽" : "🏀"
        }</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const marker = L.marker([v.latitude, v.longitude], { icon }).addTo(group);
      if (interactivePopups) {
        const el = document.createElement("div");
        el.style.minWidth = "180px";
        el.innerHTML = `
          <div style="font-weight:600;margin-bottom:2px;">${escapeHtml(v.name)}</div>
          <div style="color:#666;font-size:12px;margin-bottom:6px;">${escapeHtml(v.city)} · ${escapeHtml(v.price)}</div>
        `;
        const btn = document.createElement("button");
        btn.textContent = "View field →";
        btn.style.cssText =
          "background:#059669;color:white;border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;";
        btn.onclick = () => navigate({ to: "/fields/$fieldId", params: { fieldId: v.id } });
        el.appendChild(btn);
        marker.bindPopup(el);
      }
    }

    if (!center && points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
    } else if (!center && points.length === 1) {
      map.setView(points[0], 14);
    }
  }

  return <div ref={containerRef} className={className ?? "w-full h-full"} />;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
