"""
Streamlit Production Planning & Inventory Management Dashboard
--------------------------------------------------------------
Run locally with:
    pip install -r requirements.txt
    streamlit run app.py

DISCLAIMER: All dataset records are simulated for analytical demonstration.
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st


st.set_page_config(
    page_title="Production Planning & Inventory Management System",
    layout="wide",
    initial_sidebar_state="expanded",
)

DATA_PATH = Path(__file__).resolve().parent / "simulated_production_inventory.csv"


@st.cache_data
def load_dataset(path: Path) -> pd.DataFrame:
    return pd.read_csv(path)


def compute_metrics(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["total_available_material"] = out["opening_stock"] + out["material_received"]
    out["inventory_balance"] = out["total_available_material"] - out["material_consumed"]
    out["pending_order_material_req"] = out["pending_orders"] * out["material_per_unit"]
    out["stock_availability_pct"] = np.where(
        out["pending_order_material_req"] > 0,
        np.minimum(100.0, (out["closing_stock"] / out["pending_order_material_req"]) * 100.0),
        100.0,
    ).round(1)
    out["production_achievement_pct"] = np.where(
        out["planned_production"] > 0,
        (out["actual_production"] / out["planned_production"]) * 100.0,
        0.0,
    ).round(1)
    out["material_shortage_qty"] = np.maximum(
        0.0, out["pending_order_material_req"] - out["closing_stock"]
    ).round(1)
    out["inventory_utilization_pct"] = np.where(
        out["total_available_material"] > 0,
        (out["material_consumed"] / out["total_available_material"]) * 100.0,
        0.0,
    ).round(1)
    out["low_stock_alert"] = out["closing_stock"] <= out["reorder_level"]

    def get_status(row: pd.Series) -> str:
        if row["material_shortage_qty"] > 0:
            return "Critical Shortage"
        if row["low_stock_alert"]:
            return "Low Stock Alert"
        if row["production_achievement_pct"] < 85.0:
            return "Production Delay"
        return "Healthy"

    out["operational_status"] = out.apply(get_status, axis=1)
    return out


def main() -> None:
    st.title("Production Planning & Inventory Management System")
    st.caption("Simulated Manufacturing Dataset · Material Balance, Reorder Alerts & Capacity Coordination")

    raw_df = load_dataset(DATA_PATH)

    st.sidebar.header("Operational Filters")
    selected_lines = st.sidebar.multiselect(
        "Product Line",
        options=sorted(raw_df["product_line"].unique()),
        default=sorted(raw_df["product_line"].unique()),
    )
    status_filter = st.sidebar.selectbox(
        "Alert Filter",
        options=["All SKUs", "Low Stock & Shortages Only", "Critical Shortage Only", "Healthy Only"],
    )

    df = compute_metrics(raw_df[raw_df["product_line"].isin(selected_lines)])
    if status_filter == "Low Stock & Shortages Only":
        df = df[df["low_stock_alert"] | (df["material_shortage_qty"] > 0)]
    elif status_filter == "Critical Shortage Only":
        df = df[df["material_shortage_qty"] > 0]
    elif status_filter == "Healthy Only":
        df = df[df["operational_status"] == "Healthy"]

    # KPI Row
    c1, c2, c3, c4, c5 = st.columns(5)
    c1.metric("Planned Production", f"{int(df['planned_production'].sum()):,} units")
    c2.metric("Actual Production", f"{int(df['actual_production'].sum()):,} units")
    avg_ach = df["production_achievement_pct"].mean() if not df.empty else 0.0
    c3.metric("Avg Achievement", f"{avg_ach:.1f}%")
    c4.metric("Low-Stock Alerts", f"{int(df['low_stock_alert'].sum())} SKUs")
    c5.metric("Material Shortage", f"{df['material_shortage_qty'].sum():,.0f} units")

    if not df.empty and df["low_stock_alert"].any():
        alert_skus = ", ".join(df[df["low_stock_alert"]]["product_id"].tolist())
        st.warning(f"Reorder Alert Active for: {alert_skus}. Closing stock has reached or fallen below reorder thresholds.")

    col_left, col_right = st.columns(2)
    with col_left:
        st.subheader("Planned vs. Actual Production")
        fig1, ax1 = plt.subplots(figsize=(7, 4))
        x = np.arange(len(df))
        w = 0.36
        ax1.bar(x - w / 2, df["planned_production"], w, label="Planned", color="#94A3B8")
        ax1.bar(x + w / 2, df["actual_production"], w, label="Actual", color="#1D4ED8")
        ax1.set_xticks(x)
        ax1.set_xticklabels(df["product_id"], rotation=45, ha="right", fontsize=8)
        ax1.legend()
        st.pyplot(fig1)

    with col_right:
        st.subheader("Closing Stock vs. Reorder Level")
        fig2, ax2 = plt.subplots(figsize=(7, 4))
        colors = ["#B91C1C" if a else "#15803D" for a in df["low_stock_alert"]]
        ax2.barh(df["product_id"], df["closing_stock"], color=colors)
        ax2.scatter(df["reorder_level"], df["product_id"], color="#0F172A", marker="D", label="Reorder Level")
        ax2.invert_yaxis()
        ax2.legend()
        st.pyplot(fig2)

    st.subheader("Inventory & Production Ledger")
    st.dataframe(
        df[
            [
                "product_id",
                "product_name",
                "raw_material_name",
                "opening_stock",
                "material_received",
                "material_consumed",
                "closing_stock",
                "reorder_level",
                "planned_production",
                "actual_production",
                "pending_orders",
                "production_achievement_pct",
                "stock_availability_pct",
                "material_shortage_qty",
                "inventory_utilization_pct",
                "operational_status",
            ]
        ],
        use_container_width=True,
    )

    st.subheader("Practical Recommendations")
    st.markdown(
        """
        - **Expedite Critical Shortages:** Issue emergency purchase orders for SKUs where closing stock cannot cover pending order BOM demand.
        - **Dynamic Reorder Points:** Recalibrate safety stock for materials with supplier lead times exceeding 10 days (`316L Stainless Steel`, `Viton O-Rings`, `Ductile Cast Iron`).
        - **Production Resequencing:** Shift assembly labor to `Healthy` lines (`PRD-102`, `PRD-104`, `PRD-110`) while constrained materials await inbound delivery.
        - **Working Capital Balancing:** Trim next-period POs for high-capacity stock (`PRD-114`) to free warehouse floor space.
        """
    )


if __name__ == "__main__":
    main()
