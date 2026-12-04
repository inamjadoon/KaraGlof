"""Make the paper figures and tables from the frozen result files in data/.

Run from the repo root:  python reports/make_figures.py
Output: reports/figures/fig1..fig6 (PNG, 300 dpi, and PDF) and reports/figures/table*.csv

Nothing here re-trains or re-tunes anything: it only reads the notebook outputs, so every
number in the paper can be traced back to a file. The one new number is the
"past outburst count" baseline (a ranking by how many outbursts each lake had before 2020),
which uses only pre-2020 records and is reported for context.
"""

from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import matplotlib
import matplotlib.dates as mdates

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from matplotlib.patches import Patch  # noqa: E402
from sklearn.metrics import precision_recall_curve  # noqa: E402

from karaglof.metrics import pr_auc  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "data"
OUT = ROOT / "reports" / "figures"

SHISPER, KHURDOPIN, PASSU = "KG-HUN-363", "KG-SHM-068", "KG-HUN-357"
NAMES = {SHISPER: "Shisper", KHURDOPIN: "Khurdopin", PASSU: "Passu"}

# Colours: validated categorical slots (identity) and fixed status colours (alert levels).
BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"
INK, INK2, GRID, AXIS = "#191919", "#666666", "#e7e7e7", "#c2c2c2"
LEVEL_COLOUR = {"green": "#0aac23", "amber": "#fbb315", "red": "#dc3c3d", "no_data": "#d9d9d9"}
LEVEL_LABEL = {
    "green": "Green: no sign",
    "amber": "Amber: warning sign",
    "red": "Red: strong sign",
    "no_data": "No data (cloud)",
}

plt.rcParams.update(
    {
        "font.size": 9,
        "axes.edgecolor": AXIS,
        "axes.labelcolor": INK2,
        "xtick.color": INK2,
        "ytick.color": INK2,
        "axes.grid": True,
        "grid.color": GRID,
        "grid.linewidth": 0.6,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.titlesize": 10,
        "axes.titleweight": "bold",
        "axes.titlelocation": "left",
        "legend.frameon": False,
        "lines.linewidth": 2,
    }
)


def save(fig, name: str) -> None:
    fig.savefig(OUT / f"{name}.png", dpi=300, bbox_inches="tight", facecolor="white")
    fig.savefig(OUT / f"{name}.pdf", bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("wrote", name)


def outburst_dates(lake_id: str) -> pd.Series:
    ev = pd.read_csv(D / "labels" / "events.csv", parse_dates=["date"])
    return ev.loc[ev.lake_id == lake_id, "date"]


# ---------------------------------------------------------------- Fig 1: study area
def fig1_study_area() -> None:
    basins = gpd.read_file(D / "labels" / "basins.geojson")
    lakes = pd.read_csv(D / "labels" / "lakes.csv")
    fig, ax = plt.subplots(figsize=(6.5, 5.2))
    basins.plot(ax=ax, color="#f3f6fa", edgecolor=INK2, linewidth=0.8)
    for _, b in basins.iterrows():
        p = b.geometry.representative_point()
        ax.annotate(
            b.basin.capitalize(), (p.x, p.y), ha="center", color=INK2, fontsize=9, style="italic"
        )
    other = lakes[~lakes.lake_id.isin(NAMES)]
    ax.scatter(
        other.lon,
        other.lat,
        s=4 + 60 * np.sqrt(other.area_ref_km2),
        color=BLUE,
        alpha=0.55,
        linewidth=0,
        label=f"Glacial lake (n = {len(lakes)}); size = area",
    )
    t2 = lakes[lakes.lake_id.isin(NAMES)]
    ax.scatter(
        t2.lon,
        t2.lat,
        s=60,
        facecolor=ORANGE,
        edgecolor="white",
        linewidth=1.5,
        zorder=3,
        label="Lake with recorded outbursts (weekly Tier 2)",
    )
    for _, r in t2.iterrows():
        ax.annotate(
            NAMES[r.lake_id],
            (r.lon, r.lat),
            xytext=(6, 4),
            textcoords="offset points",
            fontsize=9,
            color=INK,
            weight="bold",
        )
    ax.set_xlabel("Longitude (°E)")
    ax.set_ylabel("Latitude (°N)")
    ax.set_aspect(1 / np.cos(np.deg2rad(36)))
    ax.grid(False)
    ax.legend(loc="lower left", fontsize=8)
    ax.set_title("Study area: Hunza, Shimshal and Shigar basins, Karakoram")
    save(fig, "fig1_study_area")


# ---------------------------------------------------------------- Fig 2: glacier speed
def fig2_glacier_speed() -> None:
    sp = pd.read_csv(D / "features" / "its_live_speed.csv")
    fig, axes = plt.subplots(2, 1, figsize=(6.5, 4.6), sharex=True)
    for ax, lake, colour in zip(axes, [KHURDOPIN, SHISPER], [BLUE, ORANGE], strict=False):
        s = sp[sp.lake_id == lake].sort_values("year")
        ax.plot(s.year, s.v_m_per_yr, color=colour, marker="o", markersize=3)
        for d in outburst_dates(lake):
            ax.axvline(d.year, color=INK2, linewidth=0.8, linestyle=":")
        ax.set_ylabel("Ice speed (m/yr)")
        ax.set_title(f"{NAMES[lake]}: fastest 10% of ice within 3 km (ITS_LIVE annual)", fontsize=9)
        ax.set_ylim(bottom=0)
    axes[1].set_xlabel("Year (dotted lines: recorded outbursts; ITS_LIVE annual data end in 2022)")
    save(fig, "fig2_glacier_speed")


# ---------------------------------------------------------------- Fig 3: detection limits
def fig3_detection() -> None:
    wk = pd.read_csv(D / "area" / "lake_area_weekly.csv", parse_dates=["week_start"])
    radar = pd.read_csv(D / "area" / "radar_test.csv")
    fig, (a, b) = plt.subplots(1, 2, figsize=(7.5, 3.4), gridspec_kw={"width_ratios": [1.6, 1]})

    s = wk[
        (wk.lake_id == SHISPER) & (wk.week_start >= "2018-06-01") & (wk.week_start < "2022-07-01")
    ]
    a.scatter(
        s.week_start, s.area_km2, s=8, color=ORANGE, linewidth=0, label="Measured weekly area"
    )
    for d in outburst_dates(SHISPER):
        if pd.Timestamp("2018-06-01") <= d < pd.Timestamp("2022-07-01"):
            a.axvline(d, color=INK2, linewidth=0.8, linestyle=":")
    a.set_ylabel("Lake area (km²)")
    a.xaxis.set_major_locator(mdates.YearLocator())
    a.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    a.set_title("(a) Shisper weekly lake area, optical")
    a.set_xlabel("Dotted lines: outbursts. Missing points: no usable image")

    radar["event"] = radar.lake + " " + pd.to_datetime(radar.outburst).dt.strftime("%Y-%m")
    events = list(dict.fromkeys(radar.event))
    for i, ev in enumerate(events):
        for window, colour, dy in [
            ("lake full (before)", BLUE, -0.12),
            ("lake empty (after)", AQUA, 0.12),
        ]:
            v = radar[(radar.event == ev) & (radar.window == window)].mean_dB
            b.scatter(v, np.full(len(v), i + dy), s=12, color=colour, linewidth=0, alpha=0.7)
            b.plot([v.mean()] * 2, [i + dy - 0.1, i + dy + 0.1], color=colour, linewidth=2.5)
    b.set_yticks(range(len(events)), events)
    b.invert_yaxis()
    b.set_xlabel("Mean Sentinel-1 backscatter in lake (dB)")
    b.set_title("(b) Radar: lake full vs empty")
    b.legend(
        handles=[
            Patch(color=BLUE, label="Full (before outburst)"),
            Patch(color=AQUA, label="Empty (after outburst)"),
        ],
        loc="upper center",
        bbox_to_anchor=(0.5, -0.2),
        fontsize=8,
        ncol=1,
    )
    fig.tight_layout()
    save(fig, "fig3_detection")


# ---------------------------------------------------------------- Tier 1 table + Fig 4
def past_count_scores(test: pd.DataFrame) -> pd.DataFrame:
    ev = pd.read_csv(D / "labels" / "events.csv", parse_dates=["date"])
    before = ev[ev.date < "2020-01-01"].groupby("lake_id").size()
    test = test.copy()
    test["past_outburst_count"] = test.lake_id.map(before).fillna(0)
    test["burst_before_2020"] = (test.past_outburst_count > 0).astype(float)
    return test


def tier1_table_and_fig4() -> None:
    m = json.loads((D / "model" / "metrics_tier1.json").read_text())["tier1"]
    test = past_count_scores(pd.read_csv(D / "model" / "test_predictions.csv"))
    rows = [
        {"method": "Random ranking (no skill)", "pr_auc": m["no_skill_pr_auc"]},
        {
            "method": "Lake burst before 2020 (yes/no)",
            "pr_auc": pr_auc(test.glof, test.burst_before_2020),
        },
        {
            "method": "Number of outbursts before 2020",
            "pr_auc": pr_auc(test.glof, test.past_outburst_count),
        },
    ]
    label = {
        "logistic_baseline": "Logistic regression",
        "lightgbm": "LightGBM (planned model)",
        "random_forest": "Random forest",
    }
    for mod in m["models"]:
        rows.append(
            {
                "method": label[mod["name"]],
                "pr_auc": mod["pr_auc"],
                "pr_auc_ci_low": mod["pr_auc_ci95"][0],
                "pr_auc_ci_high": mod["pr_auc_ci95"][1],
                "recall_top10": mod["recall_at_top10"],
                "brier": mod["brier"],
            }
        )
    ab = m["ablation"]
    rows.append(
        {
            "method": "LightGBM without the 4 glacier features",
            "pr_auc": ab["pr_auc_without_group"],
            "pr_auc_ci_low": ab["pr_auc_without_group_ci95"][0],
            "pr_auc_ci_high": ab["pr_auc_without_group_ci95"][1],
        }
    )
    table = pd.DataFrame(rows).round(4)
    table.to_csv(OUT / "table2_tier1_test.csv", index=False)
    print(table.to_string(index=False))

    fig, ax = plt.subplots(figsize=(5.2, 4))
    series = [
        ("random_forest", "Random forest", ORANGE, "-"),
        ("logistic_baseline", "Logistic regression", AQUA, "-"),
        ("past_outburst_count", "Past outburst count", INK2, "--"),
        ("lightgbm", "LightGBM (planned model)", BLUE, "-"),
    ]
    for col, name, colour, ls in series:
        p, r, _ = precision_recall_curve(test.glof, test[col])
        ax.step(
            r,
            p,
            where="post",
            color=colour,
            linestyle=ls,
            label=f"{name} (PR-AUC {pr_auc(test.glof, test[col]):.2f})",
        )
    ax.axhline(m["no_skill_pr_auc"], color=AXIS, linewidth=1)
    ax.annotate(f"Random: {m['no_skill_pr_auc']:.4f}", (0.02, 0.03), fontsize=8, color=INK2)
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.set_xlim(0, 1.02)
    ax.set_ylim(0, 1.05)
    ax.set_title(f"Tier 1 test years 2020–2025 ({int(test.glof.sum())} outburst lake-years)")
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.15), ncol=2, fontsize=8)
    save(fig, "fig4_tier1_precision_recall")


# ---------------------------------------------------------------- Fig 5: leave-one-lake-out
def fig5_leave_one_lake_out() -> None:
    lolo = pd.read_csv(D / "model" / "leave_one_lake_out.csv")
    lolo["label"] = lolo.lake_left_out + " " + lolo.year.astype(str)
    fig, ax = plt.subplots(figsize=(5.5, 3))
    y = np.arange(len(lolo))
    ax.hlines(y, lolo.rank_full_model, lolo.rank_without_seeing_lake, color=AXIS, linewidth=2)
    ax.scatter(lolo.rank_full_model, y, s=40, color=BLUE, zorder=3, label="Lake seen in training")
    ax.scatter(
        lolo.rank_without_seeing_lake,
        y,
        s=40,
        color=ORANGE,
        zorder=3,
        label="Lake hidden from training",
    )
    for yi, r in zip(y, lolo.itertuples(), strict=False):
        ax.annotate(
            str(r.rank_without_seeing_lake),
            (r.rank_without_seeing_lake, yi),
            xytext=(6, -3),
            textcoords="offset points",
            fontsize=8,
            color=INK,
        )
    ax.axvline(10, color=INK2, linewidth=0.8, linestyle=":")
    ax.annotate(
        "top 10",
        (10, len(lolo) - 0.4),
        xytext=(3, 0),
        textcoords="offset points",
        fontsize=8,
        color=INK2,
    )
    ax.set_xscale("log")
    ax.set_xlim(0.8, 1000)
    ax.set_yticks(y, lolo.label)
    ax.invert_yaxis()
    ax.set_xlabel(
        f"Rank among {int(lolo.lakes_that_year.iloc[0])} lakes (log scale; 1 = most susceptible)"
    )
    ax.set_title("Leave-one-lake-out: rank of outburst lakes")
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.3), ncol=2, fontsize=8)
    save(fig, "fig5_leave_one_lake_out")


# ---------------------------------------------------------------- Fig 6: Shisper 2022 replay
def fig6_shisper_2022() -> None:
    wk = pd.read_csv(D / "features" / "lake_week.csv", parse_dates=["week_start"])
    al = pd.read_csv(D / "tier2" / "alerts.csv", parse_dates=["week_start"])
    lo, hi = pd.Timestamp("2022-01-31"), pd.Timestamp("2022-05-30")
    w = wk[(wk.lake_id == SHISPER) & wk.week_start.between(lo, hi)]
    a = al[(al.lake_id == SHISPER) & al.week_start.between(lo, hi)]
    event = pd.Timestamp("2022-05-07")
    fig, (ax1, ax2, ax3) = plt.subplots(
        3, 1, figsize=(6.5, 5), sharex=True, gridspec_kw={"height_ratios": [2, 2, 0.8]}
    )
    centre = list((w.week_start + pd.Timedelta(days=3)).dt.to_pydatetime())
    bar_w = pd.Timedelta(days=5).to_pytimedelta()
    ax1.bar(centre, w.area_km2, width=bar_w, color=ORANGE)
    ax1.set_ylabel("Measured area (km²)")
    ax1.set_title("Shisper 2022 replay with frozen thresholds")
    ax2.bar(centre, w.t2m_anomaly_c, width=bar_w, color=BLUE)
    ax2.axhline(0, color=AXIS, linewidth=1)
    ax2.set_ylabel("Heat anomaly (°C)")
    for _, r in a.iterrows():
        ax3.barh(
            0,
            pd.Timedelta(days=6.4).to_pytimedelta(),
            left=r.week_start.to_pydatetime(),
            color=LEVEL_COLOUR[r.level],
            height=0.8,
        )
    ax3.set_yticks([0], ["Alert"])
    ax3.grid(False)
    ax3.legend(
        handles=[Patch(color=LEVEL_COLOUR[k], label=v) for k, v in LEVEL_LABEL.items()],
        loc="upper center",
        bbox_to_anchor=(0.5, -0.6),
        ncol=4,
        fontsize=8,
    )
    for ax in (ax1, ax2, ax3):
        ax.axvline(event, color=INK, linewidth=1.2, linestyle="--")
    ax2.annotate(
        "Outburst 7 May",
        (event, ax2.get_ylim()[1]),
        xytext=(-4, -2),
        textcoords="offset points",
        ha="right",
        va="top",
        fontsize=8,
        color=INK,
    )
    ax3.xaxis.set_major_locator(mdates.WeekdayLocator(byweekday=mdates.MO, interval=2))
    ax3.xaxis.set_major_formatter(mdates.DateFormatter("%d %b"))
    ax3.set_xlabel("Week starting (2022)")
    save(fig, "fig6_shisper_2022_replay")


# ---------------------------------------------------------------- Tier 2 tables
def tier2_tables() -> None:
    ev = pd.read_csv(D / "tier2" / "tier2_events.csv")
    ev[["lake", "date", "period", "lead_time_days", "detected"]].to_csv(
        OUT / "table3_tier2_events.csv", index=False
    )
    fa = pd.read_csv(D / "tier2" / "tier2_false_alarms.csv")
    al = pd.read_csv(D / "tier2" / "alerts.csv")
    measured = al[al.level != "no_data"].groupby("lake_id").size()
    summary = fa.groupby("lake_id").agg(
        raised_weeks=("raised_weeks", "sum"), false_alarm_weeks=("false_alarms", "sum")
    )
    summary["measured_weeks"] = measured
    summary["share_raised"] = (summary.raised_weeks / summary.measured_weeks).round(3)
    summary.index = summary.index.map(NAMES)
    summary.to_csv(OUT / "table4_tier2_alarms.csv")
    print(ev.to_string(index=False))
    print(summary.to_string())


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    fig1_study_area()
    fig2_glacier_speed()
    fig3_detection()
    tier1_table_and_fig4()
    fig5_leave_one_lake_out()
    fig6_shisper_2022()
    tier2_tables()
