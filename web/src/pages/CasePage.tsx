import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAlerts, useCases, useLakes, useMetrics } from "../api/client";
import type { Case, WeekAlert } from "../api/types";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { lakeName, LEVEL_STYLE, num } from "../lib/format";

export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// One coloured block per week, with the level written out (colour is never the only cue).
export function AlertStrip({ weeks, selected, onSelect }: { weeks: WeekAlert[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <div className="flex gap-0.5" role="list" aria-label="Weekly warning level">
      {weeks.map((w, i) => (
        <button
          key={w.week_start}
          role="listitem"
          onClick={() => onSelect(i)}
          title={`${w.week_start}: ${LEVEL_STYLE[w.level].label}`}
          aria-label={`Week of ${w.week_start}: ${LEVEL_STYLE[w.level].label}`}
          className={`flex-1 h-8 rounded-sm ${i === selected ? "ring-2 ring-black" : ""}`}
          style={{ background: LEVEL_STYLE[w.level].color }}
        />
      ))}
    </div>
  );
}

function LeadTimeCard({ c, note }: { c: Case; note?: string }) {
  const warned = c.lead_time_days !== null && c.lead_time_days >= 7;
  return (
    <div className={`border rounded p-3 ${warned ? "border-green-600 bg-green-50" : "border-stone-400 bg-stone-100"}`}>
      <p className="text-sm text-stone-600">{c.period ?? ""}</p>
      <p className="text-lg font-semibold">
        {c.lead_time_days === null
          ? "No warning led into this outburst"
          : `Warning signs ${c.lead_time_days} days before the outburst`}
      </p>
      <p className="text-sm">
        Frozen rules (chosen on 2015–2021 only). Target: amber or red at least 7 days ahead →{" "}
        <strong>{warned ? "met" : "not met"}</strong>. False-alarm weeks at this lake that year: {c.false_alarms}.
      </p>
      {note && <p className="text-sm mt-2">{note}</p>}
    </div>
  );
}

const SHISPER_2022_NOTE =
  "What happened: the rules raised amber on 28 March and red on 4 April 2022, when the measured lake " +
  "suddenly appeared and grew. Similar alerts were common in ordinary weeks, so these are not counted as a warning. In late April the ice- and iceberg-covered lake was mostly invisible to optical " +
  "satellites (0.05 km² measured vs 0.33 km² mapped on high-resolution Planet imagery on 2 May), the warning " +
  "lapsed, and so by the frozen definition no warning led into the 7 May outburst. The May 2022 heatwave " +
  "(+5 °C) was measured. Under-measuring the ice-covered lake is one likely cause of the miss.";

export default function CasePage() {
  const { caseId = "shisper-2022" } = useParams();
  const navigate = useNavigate();
  const cases = useCases();
  const lakes = useLakes();
  const metrics = useMetrics();
  const c = cases.data?.cases.find((x) => x.case_id === caseId);
  const from = c ? addDays(c.event_date, -84) : "";
  const to = c ? addDays(c.event_date, 42) : "";
  const alerts = useAlerts(c?.lake_id ?? "", from, to);
  const [sel, setSel] = useState(0);

  if (cases.isLoading) return <Loading />;
  if (cases.isError) return <ErrorState error={cases.error} retry={() => cases.refetch()} />;
  if (!c) return <EmptyState text={`No case called ${caseId}.`} />;

  const name = (id: string) => lakeName(lakes.data?.lakes.find((l) => l.lake_id === id)?.name ?? null, id);
  const weeks = alerts.data?.items ?? [];
  const week = weeks[Math.min(sel, weeks.length - 1)];
  const eventWeek = weeks.filter((w) => w.week_start <= c.event_date).at(-1)?.week_start;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            Replay: {name(c.lake_id)} outburst of {c.event_date}
          </h1>
          <p className="text-sm text-stone-700">
            Weekly warning signs (lake growth plus heat) as the frozen rules would have shown them, 12 weeks before to
            6 weeks after the outburst.
          </p>
        </div>
        <label className="text-sm">
          Case{" "}
          <select value={c.case_id} onChange={(e) => navigate(`/case/${e.target.value}`)} className="border rounded px-2 py-1">
            {cases.data!.cases.map((x) => (
              <option key={x.case_id} value={x.case_id}>
                {name(x.lake_id)} {x.event_date}
              </option>
            ))}
          </select>
        </label>
      </header>

      <LeadTimeCard c={c} note={c.case_id === "shisper-2022" ? SHISPER_2022_NOTE : undefined} />

      {alerts.isLoading && <Loading />}
      {alerts.isError && <ErrorState error={alerts.error} retry={() => alerts.refetch()} />}
      {weeks.length > 0 && (
        <>
          <section className="bg-white border border-stone-200 rounded p-3">
            <h2 className="font-semibold">Lake area and heat each week</h2>
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={weeks}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week_start" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="a" unit=" km²" width={70} />
                <YAxis yAxisId="t" orientation="right" unit=" °C" width={55} />
                <Tooltip />
                <Bar yAxisId="t" dataKey="t2m_anomaly_c" name="heat vs 1980–1999 normal (°C)" fill="#f4a582" />
                <Line yAxisId="a" dataKey="area_km2" name="lake area (km²)" stroke="#1f77b4" dot={{ r: 3 }} connectNulls={false} />
                {eventWeek && <ReferenceLine yAxisId="a" x={eventWeek} stroke="red" strokeWidth={2} label="outburst" />}
              </ComposedChart>
            </ResponsiveContainer>
          </section>

          <section className="bg-white border border-stone-200 rounded p-3 space-y-2">
            <h2 className="font-semibold">Warning level each week</h2>
            <AlertStrip weeks={weeks} selected={sel} onSelect={setSel} />
            <label className="block text-sm">
              Step through the weeks
              <input
                type="range"
                min={0}
                max={weeks.length - 1}
                value={Math.min(sel, weeks.length - 1)}
                onChange={(e) => setSel(Number(e.target.value))}
                className="w-full"
                aria-valuetext={week?.week_start}
              />
            </label>
            {week && (
              <div className="text-sm border-l-4 pl-3" style={{ borderColor: LEVEL_STYLE[week.level].color }}>
                <p className="font-semibold">
                  Week of {week.week_start}: {LEVEL_STYLE[week.level].label}
                  {week.week_start === eventWeek && " (outburst week)"}
                </p>
                <p>
                  Lake area {num(week.area_km2)} km² · heat {num(week.t2m_anomaly_c, 1)} °C vs normal
                </p>
                {week.reasons.length > 0 && <p className="text-stone-600">Why: {week.reasons.join("; ")}</p>}
              </div>
            )}
            <ul className="flex flex-wrap gap-3 text-xs">
              {Object.values(LEVEL_STYLE).map((s) => (
                <li key={s.label} className="flex items-center gap-1">
                  <span className="inline-block w-3 h-3 rounded-sm" style={{ background: s.color }} />
                  {s.label}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {metrics.data && (
        <p className="text-xs text-stone-500">
          Thresholds frozen on {metrics.data.tier2.frozen_utc} (tuned on {metrics.data.tier2.tuned_on}), before the 2022
          replay was looked at. <Link to="/method" className="underline">How the rules work</Link>
        </p>
      )}
    </div>
  );
}
