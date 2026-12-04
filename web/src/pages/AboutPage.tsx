import { Link } from "react-router-dom";
import { useMetrics } from "../api/client";
import { num } from "../lib/format";

const STEPS = [
  ["1. Lakes and outbursts", "Mapped 552 glacial lakes in the Hunza, Shimshal and Shigar basins from 38 years of satellite water maps, removed river pieces and ponds on glaciers, and matched 20 recorded outbursts (2000–2025) to their lakes."],
  ["2. Lake size over time", "Measured every lake's largest area each summer since 2000 (Landsat) and, for the three lakes that burst repeatedly, every week since 2015 (Landsat and Sentinel-2)."],
  ["3. Clues", "For every lake and year: lake growth, glacier speed and surges (ITS_LIVE), last summer's heat and melt (ERA5-Land), and terrain. Each clue for a year uses only data from before that year, and an automated check proves it."],
  ["4. Yearly ranking (Tier 1)", "Trained models on 2000–2017, chose settings on 2018–2019, and tested once on 2020–2025."],
  ["5. Weekly warning signs (Tier 2)", "Simple rules (fast lake growth, or a big lake during a heat spell) chosen on 2015–2021, frozen, then replayed on the 2022 and 2025 Shisper outbursts."],
];

const GLOSSARY = [
  ["GLOF", "Glacial lake outburst flood: a lake held back by ice or rock drains suddenly."],
  ["Ice-dammed lake", "A lake blocked by a glacier; when the ice dam floats or breaks, it drains within hours (Shisper, Khurdopin)."],
  ["Glacier surge", "A few months or years when a glacier flows many times faster than usual and can block a valley."],
  ["Susceptibility", "How likely a lake is to burst compared with other lakes. A ranking, not a flood alert."],
  ["PR-AUC", "A 0–1 score of how well floods are ranked near the top of a list; a random list scores about 0.0015 here."],
  ["Confidence interval", "The range the true value is very likely in. Wide here, because there are few outbursts."],
  ["Leave-one-lake-out", "Train without a lake, then test on it: shows whether a model learned general signs or just memorised that lake."],
];

// "Start here" page: the whole project in plain words, for a professor or any visitor.
export default function AboutPage() {
  const m = useMetrics().data;
  const lgbm = m?.tier1.models.find((x) => x.name === "lightgbm");
  return (
    <article className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold">About this project</h1>
        <p className="text-stone-700">
          KaraGLOF asks whether free satellite data can show which glacial lakes in the Karakoram (Pakistan) are most
          susceptible to an outburst flood, and whether warning signs appear in the weeks before a lake bursts.
        </p>
      </header>

      <section>
        <h2 className="text-lg font-semibold">Why it matters</h2>
        <p className="text-sm">
          In Hunza and Shimshal, glaciers that suddenly surge forward block valleys and create lakes that later drain
          violently. On 7 May 2022 the lake at Shisper glacier burst and destroyed the Hassanabad bridge on the
          Karakoram Highway. Monitoring is sparse, so an open, tested method would help.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">What I did</h2>
        <ol className="space-y-2 text-sm mt-1">
          {STEPS.map(([t, d]) => (
            <li key={t}>
              <strong>{t}.</strong> {d}
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white border border-stone-200 rounded p-4">
        <h2 className="text-lg font-semibold">What I found (honestly)</h2>
        <ul className="list-disc ml-5 text-sm space-y-2 mt-1">
          <li>
            <strong>Yearly ranking:</strong> the model put every lake that burst in 2020–2025 in that year's top 10 (PR-AUC{" "}
            {num(lgbm?.pr_auc)} vs {num(m?.tier1.no_skill_pr_auc, 4)} for a random list). But trained without a lake, it
            ranks that lake far lower: it <em>recognises</em> the lakes that burst again and again rather than learning
            signs that transfer to new lakes. With 20 outbursts at only 3 lakes, that is the honest limit of the data.
          </li>
          <li>
            <strong>Do glacier surges help the ranking?</strong> Suggestive but inconclusive: the improvement's 95%
            interval includes zero.
          </li>
          <li>
            <strong>Weekly warning signs:</strong> the frozen rules did not warn of the 2022 Shisper outburst. They
            raised amber and red in March–April 2022, but those alerts lapsed, and similar alerts were common in ordinary
            weeks: most raised weeks were false alarms. In 2025 the lake was not seen at all.
          </li>
          <li>
            <strong>Main lesson:</strong> with free satellite data and outbursts at only 3 lakes, neither tier is
            reliable. Optical satellites under-measure ice-covered lakes, a simple radar dark-water threshold could not map
            the Shisper lake (though its average radar signal was 1–2 dB lower when full), and cloud hides many weeks;
            this study does not separate these causes. Results were tested
            with a time-based split, the test scored once, and rules frozen before 2022.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">How to read this app</h2>
        <ul className="list-disc ml-5 text-sm space-y-1">
          <li><Link to="/" className="underline">Map</Link>: every lake coloured by its rank in the chosen year; click a lake for its page.</li>
          <li>Lake page: its size since 2000, its rank each year, and the 5 clues behind its score, in plain sentences.</li>
          <li><Link to="/case/shisper-2022" className="underline">Shisper 2022 replay</Link>: the weeks before the outburst, as the frozen rules would have shown them.</li>
          <li><Link to="/method" className="underline">Method</Link>: every score with its uncertainty, and the limitations.</li>
          <li><Link to="/data" className="underline">Data</Link>: downloads and sources.</li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Words used here</h2>
        <dl className="text-sm space-y-1">
          {GLOSSARY.map(([w, d]) => (
            <div key={w}>
              <dt className="inline font-semibold">{w}: </dt>
              <dd className="inline">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
