import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Layout from "../components/Layout";
import { riskBucket } from "../lib/format";
import { addDays, AlertStrip } from "../pages/CasePage";

function withProviders(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("disclaimer banner (project rule: on every page)", () => {
  it("says research prototype, not an official warning; the footer shows the data release", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data_version: "data-v1" }))));
    withProviders(
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<p>page</p>} />
        </Route>
      </Routes>,
    );
    expect(screen.getByRole("note")).toHaveTextContent(/Research prototype.{1,3}not an official warning/);
    expect(await screen.findByText(/Data release data-v1/)).toBeInTheDocument();
  });
});

const FORBIDDEN = /predict(s|ed|ion)?\s+(of\s+)?(glofs?|floods?|outbursts?)/i;

describe("wording rule", () => {
  it("the forbidden-wording check really catches violations", () => {
    expect("This app predicts floods").toMatch(FORBIDDEN);
    expect("prediction of GLOFs").toMatch(FORBIDDEN);
    expect("susceptibility and warning signs").not.toMatch(FORBIDDEN);
  });

  it("no source file claims to predict floods", () => {
    // every page source and index.html, read as text by Vite
    const sources = {
      ...import.meta.glob(["../**/*.{ts,tsx}", "!../test/**"], { query: "?raw", import: "default", eager: true }),
      ...import.meta.glob("../../index.html", { query: "?raw", import: "default", eager: true }),
    } as Record<string, string>;
    expect(Object.keys(sources).length).toBeGreaterThan(5);
    for (const [file, text] of Object.entries(sources)) {
      expect(text, file).not.toMatch(FORBIDDEN);
      expect(text, file).not.toMatch(/forecast/i);
    }
  });
});

describe("helpers", () => {
  it("puts every rank in a labelled risk bucket", () => {
    expect(riskBucket(1).label).toBe("Top 10");
    expect(riskBucket(11).label).toBe("Rank 11–50");
    expect(riskBucket(400).label).toBe("Rank 151+");
    expect(riskBucket(null).label).toBe("No score");
  });

  it("adds days across month ends", () => {
    expect(addDays("2022-05-07", -84)).toBe("2022-02-12");
    expect(addDays("2022-05-07", 42)).toBe("2022-06-18");
  });

  it("alert strip names each week's level (colour is never the only cue)", () => {
    render(
      <AlertStrip
        weeks={[
          { week_start: "2022-04-04", area_km2: 0.12, t2m_anomaly_c: -1.3, level: "red", reasons: [] },
          { week_start: "2022-04-18", area_km2: null, t2m_anomaly_c: 2.9, level: "no_data", reasons: [] },
        ]}
        selected={0}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByLabelText("Week of 2022-04-04: Red: strong warning sign")).toBeInTheDocument();
    expect(screen.getByLabelText("Week of 2022-04-18: No data: cloudy week")).toBeInTheDocument();
  });
});
