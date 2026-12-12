"""
Production Planning & Inventory Management System — Automated Analytics Script
-------------------------------------------------------------------------------
Generates calculated KPIs, low-stock reorder alerts, production delay risk
assessments, practical operational recommendations, and Matplotlib dashboard PNGs.

NOTE: All manufacturing and inventory figures in the bundled dataset are
100% SIMULATED for portfolio demonstration purposes.
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "simulated_production_inventory.csv"
OUTPUT_DIR = BASE_DIR / "output_charts"


def load_and_calculate(csv_path: Path) -> pd.DataFrame:
    """Load simulated production CSV and compute inventory & production KPIs."""
    df = pd.read_csv(csv_path)

    # 1. Inventory Balance & Material Consumption Checks
    df["total_available_material"] = df["opening_stock"] + df["material_received"]
    df["calculated_closing_stock"] = df["total_available_material"] - df["material_consumed"]
    df["inventory_balance"] = df["closing_stock"]

    # Expected vs. actual material consumption variance (scrap / yield indicator)
    df["expected_consumption"] = df["actual_production"] * df["material_per_unit"]
    df["consumption_variance"] = df["material_consumed"] - df["expected_consumption"]

    # 2. Stock Availability (% of Pending Order Material Demand covered by Closing Stock)
    df["pending_order_material_req"] = df["pending_orders"] * df["material_per_unit"]
    df["producible_units_remaining"] = np.floor(
        df["closing_stock"] / df["material_per_unit"]
    ).astype(int)
    df["stock_availability_pct"] = np.where(
        df["pending_order_material_req"] > 0,
        np.minimum(100.0, (df["closing_stock"] / df["pending_order_material_req"]) * 100.0),
        100.0,
    ).round(1)

    # 3. Production Achievement (%)
    df["production_achievement_pct"] = np.where(
        df["planned_production"] > 0,
        (df["actual_production"] / df["planned_production"]) * 100.0,
        0.0,
    ).round(1)
    df["production_gap_units"] = df["planned_production"] - df["actual_production"]

    # 4. Material Shortage (Units of raw material short for pending orders & reorder deficit)
    df["material_shortage_qty"] = np.maximum(
        0.0, df["pending_order_material_req"] - df["closing_stock"]
    ).round(1)
    df["reorder_deficit_qty"] = np.maximum(
        0.0, df["reorder_level"] - df["closing_stock"]
    ).round(1)

    # 5. Inventory Utilization (%)
    # Consumption utilization: share of total available material consumed in period
    df["inventory_utilization_pct"] = np.where(
        df["total_available_material"] > 0,
        (df["material_consumed"] / df["total_available_material"]) * 100.0,
        0.0,
    ).round(1)
    # Warehouse capacity utilization
    df["warehouse_capacity_pct"] = np.where(
        df["max_stock_capacity"] > 0,
        (df["closing_stock"] / df["max_stock_capacity"]) * 100.0,
        0.0,
    ).round(1)

    # 6. Low-Stock Alerts & Production Delay Classification
    df["low_stock_alert"] = df["closing_stock"] <= df["reorder_level"]

    def classify_risk(row: pd.Series) -> str:
        if row["material_shortage_qty"] > 0:
            return "Critical Shortage"
        if row["low_stock_alert"]:
            return "Low Stock Alert"
        if row["production_achievement_pct"] < 85.0:
            return "Production Delay"
        return "Healthy"

    df["operational_status"] = df.apply(classify_risk, axis=1)
    df["estimated_delay_days"] = np.where(
        df["material_shortage_qty"] > 0,
        df["supplier_lead_time_days"],
        np.where(df["low_stock_alert"], np.ceil(df["supplier_lead_time_days"] * 0.5), 0),
    ).astype(int)

    return df


def generate_recommendations(df: pd.DataFrame) -> list[str]:
    """Generate actionable, data-backed recommendations for planning & inventory control."""
    recs: list[str] = []

    critical = df[df["operational_status"] == "Critical Shortage"]
    if not critical.empty:
        skus = ", ".join(critical["product_id"].tolist())
        total_short = critical["material_shortage_qty"].sum()
        recs.append(
            f"[URGENT EXPEDITE] {len(critical)} SKUs ({skus}) face immediate material shortages "
            f"totaling {total_short:,.0f} raw material units against pending orders. "
            "Issue expedited purchase orders or split-lot air freight for longest-lead items."
        )

    low_only = df[(df["low_stock_alert"]) & (df["material_shortage_qty"] == 0)]
    if not low_only.empty:
        skus = ", ".join(low_only["product_id"].tolist())
        recs.append(
            f"[SAFETY STOCK REPLENISHMENT] {len(low_only)} SKUs ({skus}) have breached reorder levels "
            "while still covering immediate orders. Trigger standard replenishment before next MRP cycle."
        )

    under_target = df[df["production_achievement_pct"] < 85.0]
    if not under_target.empty:
        avg_ach = under_target["production_achievement_pct"].mean()
        recs.append(
            f"[CAPACITY & SCHEDULE BALANCING] {len(under_target)} lines averaged {avg_ach:.1f}% "
            "production achievement due to upstream material starvation. Re-sequence shop-floor "
            "work centers toward Healthy SKUs until inbound shipments arrive."
        )

    overstocked = df[df["warehouse_capacity_pct"] > 75.0]
    if not overstocked.empty:
        skus = ", ".join(overstocked["product_id"].tolist())
        recs.append(
            f"[WORKING CAPITAL OPTIMIZATION] {skus} exceed 75% warehouse capacity with low turnover. "
            "Reduce next-cycle PO quantities and renegotiate vendor-managed inventory (VMI) schedules."
        )

    return recs


def render_dashboard_charts(df: pd.DataFrame, output_dir: Path) -> None:
    """Create high-resolution Matplotlib figures suitable for portfolio screenshots."""
    output_dir.mkdir(parents=True, exist_ok=True)
    plt.style.use("seaborn-v0_8-whitegrid")

    fig, axes = plt.subplots(2, 2, figsize=(16, 10), dpi=160)
    fig.patch.set_facecolor("#F8FAFC")
    fig.suptitle(
        "Production Planning & Inventory Management Dashboard (Simulated Manufacturing Data)",
        fontsize=15,
        fontweight="bold",
        color="#0F172A",
        y=0.97,
    )

    # Panel 1: Planned vs Actual Production by Product ID
    ax1 = axes[0, 0]
    x = np.arange(len(df))
    width = 0.38
    ax1.bar(x - width / 2, df["planned_production"], width, label="Planned Production", color="#94A3B8")
    ax1.bar(x + width / 2, df["actual_production"], width, label="Actual Production", color="#1D4ED8")
    ax1.set_title("Planned vs. Actual Production Output (Units)", fontweight="bold", color="#0F172A")
    ax1.set_xticks(x)
    ax1.set_xticklabels(df["product_id"], rotation=45, ha="right", fontsize=8)
    ax1.set_ylabel("Units")
    ax1.legend(frameon=True)

    # Panel 2: Closing Stock vs Reorder Level
    ax2 = axes[0, 1]
    colors = [
        "#B91C1C" if s == "Critical Shortage"
        else "#D97706" if s == "Low Stock Alert"
        else "#15803D"
        for s in df["operational_status"]
    ]
    ax2.barh(df["product_id"], df["closing_stock"], color=colors, alpha=0.9, label="Closing Stock")
    ax2.scatter(df["reorder_level"], df["product_id"], color="#0F172A", marker="D", s=35, zorder=5, label="Reorder Level")
    ax2.set_title("Closing Stock vs. Reorder Thresholds", fontweight="bold", color="#0F172A")
    ax2.set_xlabel("Material Quantity")
    ax2.invert_yaxis()
    ax2.legend(frameon=True)

    # Panel 3: Production Achievement % & Inventory Utilization %
    ax3 = axes[1, 0]
    ax3.plot(df["product_id"], df["production_achievement_pct"], marker="o", linewidth=2, color="#1D4ED8", label="Production Achievement (%)")
    ax3.plot(df["product_id"], df["inventory_utilization_pct"], marker="s", linewidth=2, color="#0D9488", label="Inventory Utilization (%)")
    ax3.axhline(100, color="#64748B", linestyle="--", linewidth=1, label="100% Target")
    ax3.axhline(85, color="#D97706", linestyle=":", linewidth=1.2, label="85% Threshold")
    ax3.set_title("Production Achievement & Inventory Utilization (%)", fontweight="bold", color="#0F172A")
    ax3.set_xticks(range(len(df)))
    ax3.set_xticklabels(df["product_id"], rotation=45, ha="right", fontsize=8)
    ax3.set_ylabel("Percentage (%)")
    ax3.set_ylim(0, 120)
    ax3.legend(frameon=True, fontsize=8)

    # Panel 4: Material Shortage & Pending Order Risk
    ax4 = axes[1, 1]
    shortage_df = df[df["material_shortage_qty"] > 0].sort_values("material_shortage_qty", ascending=True)
    if not shortage_df.empty:
        ax4.barh(shortage_df["product_id"] + " (" + shortage_df["raw_material_name"].str.slice(0, 18) + ")",
                 shortage_df["material_shortage_qty"], color="#B91C1C")
        ax4.set_title("Active Material Shortages vs. Pending Orders", fontweight="bold", color="#0F172A")
        ax4.set_xlabel("Shortage Quantity (Material Units)")
    else:
        ax4.text(0.5, 0.5, "No Active Material Shortages", ha="center", va="center", fontsize=12)

    plt.tight_layout(rect=[0, 0.02, 1, 0.94])
    combined_path = output_dir / "production_inventory_dashboard.png"
    fig.savefig(combined_path, dpi=180)
    plt.close(fig)
    print(f"Saved combined dashboard screenshot -> {combined_path}")


def main() -> None:
    df = load_and_calculate(DATA_PATH)

    print("=" * 78)
    print("PRODUCTION PLANNING & INVENTORY MANAGEMENT REPORT (SIMULATED DATA)")
    print("=" * 78)
    print(f"Total SKUs Monitored      : {len(df)}")
    print(f"Total Planned Production  : {df['planned_production'].sum():,} units")
    print(f"Total Actual Production   : {df['actual_production'].sum():,} units")
    print(f"Overall Achievement       : {df['production_achievement_pct'].mean():.1f}%")
    print(f"Low-Stock Alerts Triggered: {int(df['low_stock_alert'].sum())} SKUs")
    print(f"Critical Shortages        : {int((df['material_shortage_qty'] > 0).sum())} SKUs")
    print("-" * 78)

    cols = [
        "product_id",
        "closing_stock",
        "reorder_level",
        "production_achievement_pct",
        "stock_availability_pct",
        "material_shortage_qty",
        "inventory_utilization_pct",
        "operational_status",
    ]
    print(df[cols].to_string(index=False))
    print("-" * 78)
    print("PRACTICAL RECOMMENDATIONS:")
    for idx, rec in enumerate(generate_recommendations(df), start=1):
        print(f"  {idx}. {rec}")

    render_dashboard_charts(df, OUTPUT_DIR)


if __name__ == "__main__":
    main()
