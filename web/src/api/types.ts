// Shapes of the API answers (api/app/schemas.py, SPECS §6). Every answer carries
// data_version so the banner can show which data release is on screen.

export type Basin = "hunza" | "shimshal" | "shigar";
export type Level = "green" | "amber" | "red" | "no_data";

export interface Lake {
  lake_id: string;
  name: string | null;
  basin: Basin;
  lat: number;
  lon: number;
  area_ref_km2: number;
  dam_type: string;
  glacier_id: string;
  tier2: boolean;
}

export interface LakeProps {
  lake_id: string;
  name: string | null;
  basin: Basin;
  area_ref_km2: number;
  tier2: boolean;
  risk_score: number | null;
  rank: number | null;
}

export interface LakesGeoJSON {
  type: "FeatureCollection";
  data_version: string;
  features: { type: "Feature"; geometry: { type: "Point"; coordinates: [number, number] }; properties: LakeProps }[];
}

export interface RankingItem {
  rank: number;
  lake_id: string;
  name: string | null;
  risk_score: number;
}

export interface LakeDetail extends Lake {
  data_version: string;
  area_history: { year: number; area_km2: number | null; filled: boolean }[];
  risk_history: { year: number; risk_score: number; rank: number }[];
  events: { event_id: string; date: string; date_certainty: string; source: string; notes: string }[];
}

export interface Driver {
  feature: string;
  value: string;
  shap: number;
  text: string;
}

export interface WeekAlert {
  week_start: string;
  area_km2: number | null;
  t2m_anomaly_c: number | null;
  level: Level;
  reasons: string[];
}

export interface Case {
  case_id: string;
  lake_id: string;
  event_date: string;
  lead_time_days: number | null;
  false_alarms: number;
  period: string | null;
}

interface ModelResult {
  name: string;
  pr_auc: number;
  pr_auc_ci95: [number, number];
  recall_at_top10: number;
  recall_at_top10_ci95: [number, number];
  brier: number;
  brier_ci95: [number, number];
}

export interface Metrics {
  data_version: string;
  model_version: string;
  tier1: {
    split: Record<string, [number, number]>;
    test_scored_utc: string;
    positives: Record<string, number>;
    no_skill_pr_auc: number;
    models: ModelResult[];
    ablation: {
      features: string[];
      pr_auc_without_group: number;
      pr_auc_without_group_ci95: [number, number];
      delta_pr_auc: number;
      delta_pr_auc_ci95: [number, number];
    };
    event_ranks: { name: string; year: number; rank: number; lakes_that_year: number }[];
    leave_one_lake_out: {
      lake_left_out: string;
      year: number;
      rank_without_seeing_lake: number;
      rank_full_model: number;
      lakes_that_year: number;
    }[];
  };
  tier2: {
    thresholds: Record<string, number>;
    frozen_utc: string;
    tuned_on: string;
    min_lead_days: number;
    replay_2022: { lake_id: string; event_date: string; lead_time_days: number | null; warned_at_least_7_days: boolean };
    false_alarms_per_lake_season: Record<string, number>;
    weeks_with_data_share: number;
    cases: Case[];
  };
}
