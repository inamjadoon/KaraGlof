import { NavLink, Outlet } from "react-router-dom";
import { useMetrics } from "../api/client";
import { GITHUB_URL } from "../lib/format";

// Project rule: every page says it is a research prototype, not an official warning,
// and uses the words "susceptibility" and "warning signs" only.
export function Disclaimer() {
  return (
    <div role="note" className="bg-amber-100 border-b border-amber-300 px-4 py-2 text-sm text-amber-950">
      <strong>Research prototype, not an official warning.</strong> It shows lake susceptibility and
      warning signs from satellite data; it is not a flood alert and must not be used for evacuation
      decisions.
    </div>
  );
}

// NFR-2: the app shows which data release is on screen (here, in the footer).
function DataRelease() {
  const { data } = useMetrics();
  return <>Data release {data?.data_version ?? "…"}</>;
}

const links = [
  { to: "/about", label: "About this project" },
  { to: "/", label: "Map" },
  { to: "/case/shisper-2022", label: "Shisper 2022 replay" },
  { to: "/method", label: "Method" },
  { to: "/data", label: "Data" },
];

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <NavLink to="/" className="font-semibold text-lg text-sky-900">
            KaraGLOF
          </NavLink>
          <nav className="flex flex-wrap gap-4 text-sm" aria-label="Main">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                className={({ isActive }) => (isActive ? "text-sky-800 font-semibold underline" : "text-stone-700 hover:text-sky-800")}
              >
                {l.label}
              </NavLink>
            ))}
            <a href={GITHUB_URL} className="text-stone-700 hover:text-sky-800">
              GitHub
            </a>
          </nav>
        </div>
      </header>
      <Disclaimer />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-xs text-stone-500 text-center py-4 border-t border-stone-200">
        KaraGLOF · Hunza, Shimshal and Shigar basins, Karakoram · <DataRelease /> · code MIT, data CC BY 4.0 ·{" "}
        <a href={GITHUB_URL} className="underline">
          source on GitHub
        </a>
      </footer>
    </div>
  );
}
