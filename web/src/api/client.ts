// One small fetch wrapper and one hook per API route. TanStack Query caches the
// answers, so moving between pages does not refetch the same data.
//
// Two data modes, same answers:
// * "api" (development): live FastAPI at /api/v1 (Vite forwards /api to port 8000).
// * "static" (the public site on GitHub Pages): the same answers saved as JSON files
//   by `python api/export_static.py`, so no server is needed. The API only serves
//   fixed released files, so nothing is lost.
import { useQuery } from "@tanstack/react-query";
import type { Case, Driver, Lake, LakeDetail, LakesGeoJSON, Metrics, RankingItem, WeekAlert } from "./types";

export const STATIC = import.meta.env.VITE_DATA_MODE === "static";
const API = `${import.meta.env.VITE_API_URL ?? ""}/api/v1`;
const FILES = `${import.meta.env.BASE_URL}data`;

async function get<T>(apiPath: string, staticPath: string): Promise<T> {
  const url = STATIC ? `${FILES}/${staticPath}` : `${API}${apiPath}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json() as Promise<T>;
}

export const useMetrics = () =>
  useQuery({ queryKey: ["metrics"], queryFn: () => get<Metrics>("/metrics", "metrics.json") });

export const useLakes = () =>
  useQuery({ queryKey: ["lakes"], queryFn: () => get<{ data_version: string; lakes: Lake[] }>("/lakes", "lakes.json") });

export const useLakesGeo = (year: number) =>
  useQuery({ queryKey: ["geo", year], queryFn: () => get<LakesGeoJSON>(`/lakes.geojson?year=${year}`, `geo/${year}.json`) });

export const useRanking = (year: number, basin: string) =>
  useQuery({
    queryKey: ["ranking", year, basin],
    queryFn: () =>
      get<{ year: number; items: RankingItem[] }>(
        `/rankings?year=${year}&limit=10${basin ? `&basin=${basin}` : ""}`,
        `rankings/${year}_${basin || "all"}.json`,
      ),
  });

export const useLake = (id: string) =>
  useQuery({ queryKey: ["lake", id], queryFn: () => get<LakeDetail>(`/lakes/${id}`, `lake/${id}.json`) });

export const useExplain = (id: string, year: number) =>
  useQuery({
    queryKey: ["explain", id, year],
    queryFn: async () =>
      STATIC
        ? { items: (await get<Record<string, Driver[]>>("", `explain/${id}.json`))[String(year)] ?? [] }
        : get<{ items: Driver[] }>(`/lakes/${id}/explain?year=${year}`, ""),
  });

export const useAlerts = (id: string, from: string, to: string) =>
  useQuery({
    queryKey: ["alerts", id, from, to],
    queryFn: async () => {
      if (!STATIC) return get<{ items: WeekAlert[] }>(`/alerts/${id}?from=${from}&to=${to}`, "");
      const all = await get<{ items: WeekAlert[] }>("", `alerts/${id}.json`);
      return { items: all.items.filter((w) => w.week_start >= from && w.week_start <= to) };
    },
    enabled: Boolean(id),
  });

export const useCases = () =>
  useQuery({ queryKey: ["cases"], queryFn: () => get<{ cases: Case[] }>("/cases", "cases.json") });

export const downloadUrl = (name: string) => (STATIC ? `${FILES}/downloads/${name}.csv` : `${API}/downloads/${name}`);
