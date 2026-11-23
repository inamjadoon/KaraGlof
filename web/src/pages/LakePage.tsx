import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useExplain, useLake } from "../api/client";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { lakeName, YEARS } from "../lib/format";

// Lake detail (SPECS §7): area since 2000, risk rank 2020-2025, the 5 SHAP drivers
// for a chosen year in plain sentences, and the recorded outbursts.
export default function LakePage() {
  const { id = "" } = useParams();
  const [year, setYear] = useState(2025);
  const lake = useLake(id);
  const drivers = useExplain(id, year);

  if (lake.isLoading) return <Loading />;
  if (lake.isError) return <ErrorState error={lake.error} retry={() => lake.refetch()} />;
  const d = lake.data!;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm">
          <Link to="/" className="underline">
            ← Map
          </Link>
        </p>
        <h1 className="text-2xl font-semibold">{lakeName(d.name, d.lake_id)}</h1>
        <p className="text-sm text-stone-700">
          {d.lake_id} · {d.basin} basin · {d.lat.toFixed(3)}°N {d.lon.toFixed(3)}°E · reference area{" "}
          {d.area_ref_km2.toFixed(3)} km² · dam type {d.dam_type}
          {d.tier2 && <span className="ml-2 px-2 py-0.5 rounded bg-gray-900 text-white text-xs">Tier 2: weekly warning signs</span>}
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="bg-white border border-stone-200 rounded p-3">
          <h2 className="font-semibold">Lake area each melt season (Landsat)</h2>
          <p className="text-xs text-stone-500 mb-2">Gaps = too few clear satellite looks that year (left empty, never guessed).</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.area_history}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis unit=" km²" width={70} />
              <Tooltip formatter={(v: number) => `${v.toFixed(3)} km²`} />
              <Line dataKey="area_km2" name="area" stroke="#1f77b4" dot={{ r: 2 }} connectNulls={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-stone-200 rounded p-3">
          <h2 className="font-semibold">Susceptibility rank, 2020–2025</h2>
          <p className="text-xs text-stone-500 mb-2">Rank among 552 lakes (1 = most susceptible).</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.risk_history}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis reversed domain={[1, "auto"]} allowDecimals={false} width={50} />
              <Tooltip formatter={(v: number) => `rank ${v}`} />
              <Line dataKey="rank" stroke="#440154" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-white border border-stone-200 rounded p-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="font-semibold">What drove the score</h2>
          <label className="text-sm">
            Year{" "}
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="border rounded px-2 py-1">
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-stone-500 mb-2">
          The 5 clues that moved this lake's score most (SHAP), each using only data from before {year}.
        </p>
        {drivers.isLoading && <Loading />}
        {drivers.isError && <ErrorState error={drivers.error} retry={() => drivers.refetch()} />}
        {drivers.data && drivers.data.items.length === 0 && <EmptyState text="No data for this year." />}
        <ul className="space-y-1 text-sm">
          {drivers.data?.items.map((r) => (
            <li key={r.feature} className="flex gap-2">
              <span aria-hidden className={r.shap > 0 ? "text-red-700" : "text-sky-700"}>
                {r.shap > 0 ? "▲" : "▼"}
              </span>
              {r.text}
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white border border-stone-200 rounded p-3">
        <h2 className="font-semibold mb-2">Recorded outbursts (2000–2025)</h2>
        {d.events.length === 0 ? (
          <EmptyState text="No outburst recorded at this lake in 2000–2025." />
        ) : (
          <table className="text-sm w-full">
            <thead>
              <tr className="text-left text-stone-500">
                <th>Date</th>
                <th>Known to the</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {d.events.map((e) => (
                <tr key={e.event_id} className="border-t">
                  <td className="py-1">{e.date}</td>
                  <td>{e.date_certainty}</td>
                  <td className="text-xs break-all">{e.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
