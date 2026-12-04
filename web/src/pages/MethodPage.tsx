import { useMetrics } from "../api/client";
import { ErrorState, Loading } from "../components/States";
import { ci, num, pct } from "../lib/format";

const MODEL_NAMES: Record<string, string> = {
  logistic_baseline: "Logistic regression (baseline)",
  random_forest: "Random Forest",
  lightgbm: "LightGBM (planned model)",
};

// Method (SPECS §7): how it was built, every score with its 95% interval, the honesty
// checks, the ablation, Tier 2, and the limitations. Accuracy is never shown.
export default function MethodPage() {
  const m = useMetrics();
  if (m.isLoading) return <Loading />;
  if (m.isError) return <ErrorState error={m.error} retry={() => m.refetch()} />;
  const { tier1: t1, tier2: t2 } = m.data!;
  const a = t1.ablation;

  return (
    <article className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-semibold">Method and results</h1>

      <section>
        <h2 className="text-lg font-semibold">Data</h2>
        <p className="text-sm">
          552 glacial lakes (≥ 0.01 km², within 10 km of a glacier, river pieces and ponds on glaciers removed) in the
          Hunza, Shimshal and Shigar basins; 20 recorded outbursts 2000–2025 (GLOF database v4.2 plus 2025 news
          reports). Yearly lake area from Landsat, weekly area from Landsat 8/9 and Sentinel-2, glacier speed from
          ITS_LIVE, climate from ERA5-Land. Every clue for year Y uses only data up to 31 December of Y−1, and an
          automated check proves it.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Tier 1: yearly susceptibility ranking</h2>
        <p className="text-sm">
          Learn on {t1.split.train.join("–")}, choose settings on {t1.split.validation.join("–")}, test once on{" "}
          {t1.split.test.join("–")} (scored {t1.test_scored_utc}). Positive lake-years: train {t1.positives.train},
          validation {t1.positives.validation}, test {t1.positives.test}. A random ranking would score PR-AUC{" "}
          {num(t1.no_skill_pr_auc, 4)}.
        </p>
        <div className="overflow-x-auto">
          <table className="text-sm mt-2 min-w-full">
            <thead>
              <tr className="text-left text-stone-500">
                <th className="pr-4">Model (test 2020–2025)</th>
                <th className="pr-4">PR-AUC [95% CI]</th>
                <th className="pr-4">Recall at top-10 [95% CI]</th>
                <th>Brier [95% CI]</th>
              </tr>
            </thead>
            <tbody>
              {t1.models.map((r) => (
                <tr key={r.name} className="border-t">
                  <td className="pr-4 py-1">{MODEL_NAMES[r.name] ?? r.name}</td>
                  <td className="pr-4">
                    {num(r.pr_auc)} {ci(r.pr_auc_ci95)}
                  </td>
                  <td className="pr-4">
                    {pct(r.recall_at_top10)} {ci(r.recall_at_top10_ci95, 2)}
                  </td>
                  <td>
                    {num(r.brier, 4)} {ci(r.brier_ci95, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-stone-500 mt-1">
          The model was fixed before the test: Random Forest scored higher, but switching after seeing test results would
          be test-set selection. Scores are rankings (class weights), not probabilities.
        </p>

        <h3 className="font-semibold mt-4">Honesty check: does it generalise to a lake it never saw?</h3>
        <table className="text-sm mt-1">
          <thead>
            <tr className="text-left text-stone-500">
              <th className="pr-4">Lake</th>
              <th className="pr-4">Outburst year</th>
              <th className="pr-4">Rank, full model</th>
              <th>Rank, trained without that lake</th>
            </tr>
          </thead>
          <tbody>
            {t1.leave_one_lake_out.map((r) => (
              <tr key={`${r.lake_left_out}${r.year}`} className="border-t">
                <td className="pr-4 py-1">{r.lake_left_out}</td>
                <td className="pr-4">{r.year}</td>
                <td className="pr-4">
                  {r.rank_full_model} of {r.lakes_that_year}
                </td>
                <td>
                  {r.rank_without_seeing_lake} of {r.lakes_that_year}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm mt-2">
          <strong>Reading:</strong> the yearly model ranks the known recurrent-outburst lakes at the top, but when it has
          never seen a lake it ranks it far lower. With 15 positive lake-years at only 3 lakes, it recognises those
          lakes (static terrain clues act as a fingerprint) rather than learning warning signs that transfer to new
          lakes.
        </p>

        <h3 className="font-semibold mt-4">Research question: do glacier-surge clues help?</h3>
        <p className="text-sm">
          PR-AUC without the glacier group ({a.features.join(", ")}): {num(a.pr_auc_without_group)}{" "}
          {ci(a.pr_auc_without_group_ci95)}. Difference with − without: <strong>{a.delta_pr_auc >= 0 ? "+" : ""}
          {num(a.delta_pr_auc)}</strong>, 95% CI {ci(a.delta_pr_auc_ci95)}.{" "}
          {a.delta_pr_auc_ci95[0] <= 0
            ? "The interval includes zero: inconclusive with so few test outbursts."
            : "The interval excludes zero."}
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Tier 2: weekly warning signs</h2>
        <p className="text-sm">
          Rules, not a trained model. Amber: lake area grew more than {t2.thresholds.growth_2w_pct}% in 2 weeks, or the
          area is above the lake's {t2.thresholds.percentile_amber}th percentile with heat above +
          {t2.thresholds.anomaly_amber_c} °C. Red: amber in 2 consecutive measured weeks, or above the{" "}
          {t2.thresholds.percentile_red}th percentile with heat above +{t2.thresholds.anomaly_red_c} °C. Settings chosen on{" "}
          {t2.tuned_on} only and frozen on {t2.frozen_utc}, before the 2022 replay. {pct(t2.weeks_with_data_share)} of
          weeks have a clear satellite look; the rest are shown as "no data".
        </p>
        <p className="text-sm mt-2">
          <strong>Result:</strong> Shisper 2022 replay:{" "}
          {t2.replay_2022.warned_at_least_7_days ? "warned at least 7 days ahead" : "no warning led into the outburst"}.
          False-alarm weeks per lake and year:{" "}
          {Object.entries(t2.false_alarms_per_lake_season)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ")}
          .
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Limitations</h2>
        <ul className="list-disc ml-5 text-sm space-y-1">
          <li>Only 20 outbursts, at 3 lakes: no general yearly susceptibility model can be learned from this data.</li>
          <li>Ice- and iceberg-covered lakes are missed or underestimated by optical satellites, and a simple Sentinel-1
            radar dark-water threshold could not map the Shisper lake (its average signal was only 1–2 dB lower when full);
            about a third of weeks are cloudy.</li>
          <li>The global Landsat water layer (JRC GSW) misses short-lived ice-dammed lakes; Tier 2 outlines were mapped
            from Sentinel-2 instead.</li>
          <li>ITS_LIVE annual glacier speeds end in 2022 and underestimate peak surge speeds.</li>
          <li>No field validation and no downstream flood modelling. This is a research prototype, not a warning service.</li>
        </ul>
      </section>
    </article>
  );
}
