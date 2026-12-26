import { lazy, Suspense } from "react";
import type { LiveIncident, LivePicture, LiveUnit } from "./api";
import { useDark } from "./theme";

// Loaded only by people who see a map: it is larger than the rest of the app together.
const CityMap = lazy(() => import("./CityMap"));

/** The part of the live city that is drawn. A driver's map is made from one trip. */
export type MapPicture = {
  units: Pick<
    LiveUnit,
    "id" | "registration" | "latitude" | "longitude" | "seen_seconds_ago" | "incident_id"
  >[];
  incidents: Pick<
    LiveIncident,
    "id" | "severity" | "status" | "latitude" | "longitude" | "unit_id" | "hospital_id"
  >[];
  hospitals: LivePicture["hospitals"];
};

type Props = {
  picture: MapPicture | null;
  selected?: number | null;
  onSelect?: (incident: number) => void;
};

export function LiveMap({ picture, ...rest }: Props) {
  const dark = useDark();
  const loading = <p className="p-4 text-quiet">Loading the map…</p>;
  if (!picture) return loading;
  return (
    <Suspense fallback={loading}>
      <CityMap picture={picture} dark={dark} {...rest} />
    </Suspense>
  );
}
