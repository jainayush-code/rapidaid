import {
  type GeoJSONSource,
  LngLatBounds,
  Map as MapLibre,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import type { Place } from "./api";
import type { MapPicture } from "./LiveMap";

setWorkerUrl(workerUrl);

const QUIET_SECONDS = 30;
const LINE = { light: "#1f5fd0", dark: "#ffd42e" };
const FREE = "#00936a";
const LOST = "#7b8d94";

type Unit = MapPicture["units"][number];
type Props = {
  picture: MapPicture;
  dark: boolean;
  selected?: number | null;
  onSelect?: (incident: number) => void;
};

/** Swapping the darkest and the brightest value turns the free day map into a night map. */
const streets = (dark: boolean) => ({
  "raster-brightness-min": dark ? 0.92 : 0,
  "raster-brightness-max": dark ? 0.06 : 1,
  "raster-hue-rotate": dark ? 180 : 0,
  "raster-saturation": dark ? -0.55 : -0.35,
  "raster-contrast": dark ? -0.1 : 0,
  "raster-opacity": dark ? 0.75 : 0.8,
});
const land = (dark: boolean) => (dark ? "#0d1c24" : "#e8efec");

const at = (place: Place): [number, number] => [place.longitude, place.latitude];
const lost = (unit: Unit) => unit.seen_seconds_ago > QUIET_SECONDS;

const AMBULANCE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 10H6M8 8v4M14 18V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.7a1 1 0 0 0-.2-.6L18.5 8.4a1 1 0 0 0-.8-.4H14"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>';

type Pin = { place: Place; text: string; look: string; id?: number };

function draw({ text, look }: Pin, onClick?: () => void) {
  const element = document.createElement(onClick ? "button" : "div");
  element.className = `pin ${look}`;
  if (look.includes("pin-unit") || look.includes("pin-lost")) element.innerHTML = AMBULANCE;
  if (look.includes("pin-hospital")) {
    const letter = document.createElement("b");
    letter.textContent = "H ";
    element.append(letter);
  }
  element.append(text);
  if (onClick) {
    element.style.cursor = "pointer";
    element.addEventListener("click", onClick);
  }
  return element;
}

/** The line from a unit to where it is going next. */
function heading(picture: MapPicture, incidentId: number | null | undefined) {
  const incident = picture.incidents.find((one) => one.id === incidentId);
  const unit = picture.units.find((one) => one.id === incident?.unit_id);
  if (!incident || !unit) return null;
  const hospital = picture.hospitals.find((one) => one.id === incident.hospital_id);
  const goal = incident.status === "to_hospital" ? hospital : incident;
  return goal ? [at(unit), at(goal)] : null;
}

export default function CityMap({ picture, dark, selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; drawn: string }>());
  const select = useRef(onSelect);
  const night = useRef(dark);
  const fitted = useRef("");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    select.current = onSelect;
    night.current = dark;
  });

  useEffect(() => {
    if (!box.current) return;
    let created: MapLibre;
    try {
      created = new MapLibre({
        container: box.current,
        center: [75.79, 26.91],
        zoom: 11.5,
        maxZoom: 18,
        style: {
          version: 8,
          sources: {
            streets: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            { id: "land", type: "background", paint: { "background-color": land(night.current) } },
            { id: "streets", type: "raster", source: "streets", paint: streets(night.current) },
          ],
        },
      });
    } catch {
      setFailed(true); // no WebGL on this computer
      return;
    }
    created.addControl(new NavigationControl({ showCompass: false }));
    // Markers follow the map at once while it moves, and glide while it stands still.
    const frame = created.getContainer().classList;
    frame.add("glide");
    created.on("movestart", () => frame.remove("glide"));
    created.on("moveend", () => frame.add("glide"));
    created.on("style.load", () => {
      const empty = { type: "FeatureCollection" as const, features: [] };
      created.addSource("heading", { type: "geojson", data: empty });
      created.addLayer({
        id: "heading",
        type: "line",
        source: "heading",
        paint: {
          "line-color": LINE[night.current ? "dark" : "light"],
          "line-width": 4,
          "line-dasharray": [2, 1.5],
        },
      });
      // Free units are drawn as shapes, not page elements, so thousands stay smooth.
      created.addSource("free", { type: "geojson", data: empty });
      created.addLayer({
        id: "free",
        type: "circle",
        source: "free",
        paint: {
          "circle-radius": 7,
          "circle-color": ["case", ["get", "lost"], LOST, FREE],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2,
        },
      });
      created.on("click", "free", (event) => {
        const unit = event.features?.[0]?.properties;
        if (!unit) return;
        new Popup()
          .setLngLat(event.lngLat)
          .setText(`${unit.name}: ${unit.lost ? "no signal" : "free"}`)
          .addTo(created);
      });
      setReady(true);
    });
    map.current = created;
    const drawn = markers.current;
    return () => {
      drawn.clear();
      map.current = null;
      setReady(false);
      created.remove();
    };
  }, []);

  useEffect(() => {
    const current = map.current;
    if (!current || !ready) return;
    current.setPaintProperty("land", "background-color", land(dark));
    for (const [name, value] of Object.entries(streets(dark))) {
      current.setPaintProperty("streets", name as keyof ReturnType<typeof streets>, value);
    }
    current.setPaintProperty("heading", "line-color", LINE[dark ? "dark" : "light"]);
  }, [dark, ready]);

  useEffect(() => {
    const current = map.current;
    if (!current || !ready) return;
    const wanted = new Map<string, Pin>();
    for (const hospital of picture.hospitals) {
      wanted.set(`h${hospital.id}`, { place: hospital, text: hospital.name, look: "pin-hospital" });
    }
    for (const incident of picture.incidents) {
      const text = `P${incident.severity} #${incident.id}`;
      const level = incident.severity <= 2 ? `pin-p${incident.severity}` : "pin-case";
      const look = incident.id === selected ? `${level} pin-chosen` : level;
      wanted.set(`i${incident.id}`, { place: incident, text, look, id: incident.id });
    }
    const free: Unit[] = [];
    for (const unit of picture.units) {
      if (unit.incident_id === null) free.push(unit);
      else {
        const text = lost(unit) ? `${unit.registration}, no signal` : unit.registration;
        wanted.set(`u${unit.id}`, {
          place: unit,
          text,
          look: lost(unit) ? "pin-lost" : "pin-unit",
        });
      }
    }

    for (const [key, { marker }] of markers.current) {
      if (wanted.has(key)) continue;
      marker.remove();
      markers.current.delete(key);
    }
    for (const [key, pin] of wanted) {
      const drawn = `${pin.look} ${pin.text}`;
      const existing = markers.current.get(key);
      if (existing?.drawn === drawn) {
        existing.marker.setLngLat(at(pin.place));
        continue;
      }
      existing?.marker.remove();
      const { id } = pin;
      const click = id !== undefined && select.current ? () => select.current?.(id) : undefined;
      const marker = new Marker({ element: draw(pin, click) });
      markers.current.set(key, { marker: marker.setLngLat(at(pin.place)).addTo(current), drawn });
    }

    current.getSource<GeoJSONSource>("free")?.setData({
      type: "FeatureCollection",
      features: free.map((unit) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: at(unit) },
        properties: { name: unit.registration, lost: lost(unit) },
      })),
    });
    const line = heading(picture, selected);
    current.getSource<GeoJSONSource>("heading")?.setData({
      type: "FeatureCollection",
      features: line
        ? [{ type: "Feature", geometry: { type: "LineString", coordinates: line }, properties: {} }]
        : [],
    });

    // Move the view only when the subject changes, never while someone is looking around.
    const chosen = picture.incidents.find((one) => one.id === selected);
    const subject = `${selected}-${chosen?.unit_id}-${chosen?.status === "to_hospital"}`;
    const points = line ?? (chosen ? [at(chosen)] : []);
    if (subject !== fitted.current && points.length > 0) {
      fitted.current = subject;
      const bounds = new LngLatBounds();
      for (const point of points) bounds.extend(point);
      // A large map has the alerts at its top and the legend at its bottom.
      const edge = current.getContainer().clientHeight > 500 ? 120 : 50;
      const padding = { top: edge, bottom: edge, left: 70, right: 70 };
      current.fitBounds(bounds, { padding, maxZoom: 14, duration: 500 });
    }
  }, [picture, ready, selected]);

  if (failed) {
    return (
      <p className="p-4 text-quiet">
        This device cannot draw the map. The lists on this page have the same information.
      </p>
    );
  }
  return <div ref={box} className="h-full w-full" />;
}
