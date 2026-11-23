import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import { Link, useNavigate } from "react-router-dom";
import { useLakesGeo, useRanking } from "../api/client";
import type { LakesGeoJSON } from "../api/types";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { lakeName, RISK_BUCKETS, riskBucket, YEARS } from "../lib/format";

const BASINS = [
  { value: "", label: "All three basins" },
  { value: "hunza", label: "Hunza" },
  { value: "shimshal", label: "Shimshal" },
  { value: "shigar", label: "Shigar" },
];

// Flies the map to the lake chosen in the top-10 list (SPECS §7: "flies the map to it").
function FlyTo({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, 11);
  }, [map, target]);
  return null;
}

function LakeMap({ geo, basin, target }: { geo: LakesGeoJSON; basin: string; target: [number, number] | null }) {
  const navigate = useNavigate();
  const features = geo.features.filter((f) => !basin || f.properties.basin === basin);
  // Draw low ranks first so the top-ranked lakes end up on top.
  const ordered = [...features].sort((a, b) => (b.properties.rank ?? 9999) - (a.properties.rank ?? 9999));
  return (
    <MapContainer center={[35.95, 75.2]} zoom={8} className="h-[460px] w-full rounded border border-stone-300" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyTo target={target} />
      {ordered.map((f) => {
        const p = f.properties;
        const bucket = riskBucket(p.rank);
        const [lon, lat] = f.geometry.coordinates;
        return (
          <CircleMarker
            key={p.lake_id}
            center={[lat, lon]}
            radius={3 + 14 * Math.sqrt(p.area_ref_km2)}
            pathOptions={{
              color: p.tier2 ? "#111827" : bucket.color,
              weight: p.tier2 ? 3 : 1,
              fillColor: bucket.color,
              fillOpacity: 0.8,
            }}
            eventHandlers={{ click: () => navigate(`/lake/${p.lake_id}`) }}
          >
            <Tooltip>
              <strong>{lakeName(p.name, p.lake_id)}</strong>
              <br />
              {p.rank ? `Rank ${p.rank} of ${geo.features.length} · score ${p.risk_score?.toFixed(3)}` : "No score"}
              <br />
              {bucket.label} · click for details
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Legend">
      {RISK_BUCKETS.map((b) => (
        <li key={b.label} className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full border border-stone-400" style={{ background: b.color }} />
          {b.label}
        </li>
      ))}
      <li className="flex items-center gap-1">
        <span className="inline-block w-3 h-3 rounded-full border-[3px] border-gray-900" /> Tier 2 lake (weekly
        warning signs)
      </li>
      <li>Circle size = lake area</li>
    </ul>
  );
}

export default function MapPage() {
  const [year, setYear] = useState(2025);
  const [basin, setBasin] = useState("");
  const [target, setTarget] = useState<[number, number] | null>(null);
  const geo = useLakesGeo(year);
  const ranking = useRanking(year, basin);
  const coords = (id: string) => {
    const f = geo.data?.features.find((x) => x.properties.lake_id === id);
    return f ? ([f.geometry.coordinates[1], f.geometry.coordinates[0]] as [number, number]) : null;
  };

  return (
    <div className="space-y-4">
      <aside className="bg-sky-50 border border-sky-200 rounded p-3 text-sm">
        <strong>New here? The 30-second summary.</strong> This research prototype ranks 552 glacial lakes in the
        Karakoram by susceptibility to an outburst flood, and replays weekly warning signs before the 2022 Shisper
        outburst. Honest result: the ranking recognises lakes that burst again and again, and warning signs are limited
        by how well satellites can see ice-covered lakes.{" "}
        <Link to="/about" className="underline font-semibold">
          Read the whole story
        </Link>
      </aside>

      <div>
        <h1 className="text-2xl font-semibold">Glacial lake susceptibility, {year}</h1>
        <p className="text-sm text-stone-700 max-w-3xl">
          Each year, a LightGBM model ranks the 552 glacial lakes of the Hunza, Shimshal and Shigar basins by
          susceptibility to an outburst flood, using only information from earlier years. The ranking mainly
          recognises lakes with a history of outbursts; see <Link to="/method" className="underline">Method</Link>{" "}
          for how well it works and its limits.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <label className="text-sm">
          Year
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="block border rounded px-2 py-1">
            {YEARS.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Basin
          <select value={basin} onChange={(e) => setBasin(e.target.value)} className="block border rounded px-2 py-1">
            {BASINS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <Legend />
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_300px]">
        <div>
          {geo.isLoading && <Loading label="Loading the map" />}
          {geo.isError && <ErrorState error={geo.error} retry={() => geo.refetch()} />}
          {geo.data && <LakeMap geo={geo.data} basin={basin} target={target} />}
        </div>

        <section aria-labelledby="top10" className="bg-white border border-stone-200 rounded p-3">
          <h2 id="top10" className="font-semibold mb-2">
            Top 10 in {year}
            {basin && ` (${basin})`}
          </h2>
          {ranking.isLoading && <Loading label="Loading the ranking" />}
          {ranking.isError && <ErrorState error={ranking.error} retry={() => ranking.refetch()} />}
          {ranking.data && ranking.data.items.length === 0 && <EmptyState text="No data for this year." />}
          <ol className="space-y-1 text-sm">
            {ranking.data?.items.map((r) => (
              <li key={r.lake_id} className="flex items-center justify-between gap-2">
                <button className="text-left hover:underline" onClick={() => setTarget(coords(r.lake_id))} title="Show on the map">
                  <span className="font-mono text-stone-500 mr-1">{r.rank}.</span>
                  {lakeName(r.name, r.lake_id)}
                </button>
                <Link to={`/lake/${r.lake_id}`} className="text-sky-800 underline text-xs whitespace-nowrap">
                  details
                </Link>
              </li>
            ))}
          </ol>
          <p className="text-xs text-stone-500 mt-3">Scores are rankings, not probabilities of a flood.</p>
        </section>
      </div>
    </div>
  );
}
