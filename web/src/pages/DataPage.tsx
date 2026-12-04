import { downloadUrl } from "../api/client";
import { GITHUB_URL } from "../lib/format";

const DOWNLOADS = [
  { name: "lakes", label: "Lakes", desc: "552 glacial lakes: ID, name, basin, location, area, dam type, parent glacier" },
  { name: "events", label: "Outbursts", desc: "20 recorded outbursts 2000–2025 with date certainty and source" },
  { name: "lake_year", label: "Lake-year table", desc: "the frozen Tier 1 dataset: label + 15 clues per lake and year" },
  { name: "ranking", label: "Ranking", desc: "susceptibility score and rank of every lake, 2020–2025" },
];

const SOURCES = [
  ["GLOF database v4.2", "Lützow & Veh, Zenodo doi:10.5281/zenodo.23370149 (CC BY 4.0)"],
  ["News reports (2025 outbursts)", "Dawn, 8 and 11 August 2025; Tribune/ANI 11 August 2025"],
  ["JRC Global Surface Water v1.4", "Pekel et al. 2016, European Commission JRC"],
  ["Landsat 5/7/8/9 Collection 2", "USGS / NASA"],
  ["Sentinel-2 and Sentinel-1", "Copernicus, European Space Agency"],
  ["ITS_LIVE glacier velocity v2", "NASA MEaSUREs ITS_LIVE"],
  ["ERA5-Land", "ECMWF / Copernicus Climate Change Service"],
  ["RGI v7 glacier outlines", "RGI Consortium 2023"],
  ["HydroBASINS, MERIT Hydro", "Lehner & Grill 2013; Yamazaki et al. 2019"],
  ["NASADEM", "NASA JPL"],
];

// Data (SPECS §7): downloads, sources and licences, with the Zenodo DOI (concept DOI: all versions).
export default function DataPage() {
  return (
    <article className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-semibold">Data</h1>
      <section>
        <h2 className="text-lg font-semibold">Downloads (CSV)</h2>
        <ul className="space-y-2 text-sm mt-2">
          {DOWNLOADS.map((d) => (
            <li key={d.name}>
              <a href={downloadUrl(d.name)} className="text-sky-800 underline font-semibold">
                {d.label}
              </a>{" "}
              — {d.desc}
            </li>
          ))}
        </ul>
        <p className="text-sm mt-3">
          Code and data archived on Zenodo:{" "}
          <a href="https://doi.org/10.5281/zenodo.24817380" className="underline font-semibold">
            doi:10.5281/zenodo.24817380
          </a>
          . Code and the full pipeline (Colab notebooks 01–05) are on <a href={GITHUB_URL} className="underline">GitHub</a>.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Sources and credits</h2>
        <table className="text-sm mt-2">
          <tbody>
            {SOURCES.map(([what, who]) => (
              <tr key={what} className="border-t">
                <td className="pr-4 py-1 font-medium">{what}</td>
                <td>{who}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm mt-3">
          Licences: code MIT; derived data CC BY 4.0, except the upstream-area values from MERIT Hydro, which keep MERIT
          Hydro's licence (CC BY-NC 4.0 or ODbL 1.0). Please credit the sources above.
        </p>
      </section>
    </article>
  );
}
