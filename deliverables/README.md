# Production Planning & Inventory Management System

> **Simulation Notice:** All production schedules, raw material balances, supplier lead times, and order quantities in this project are **100% simulated** for portfolio and analytical demonstration purposes. This repository does not represent real factory deployment or proprietary plant operations.

## Project Objective

Demonstrate practical manufacturing planning and inventory control workflows—connecting raw material receipts, shop-floor consumption, reorder thresholds, production achievement, shortage detection, and operational coordination into a single analytical system.

## Key Capabilities

- **Simulated Manufacturing Dataset (`simulated_production_inventory.csv`)**: 14 multi-line industrial SKUs across Fluid Control, Powertrain, Hydraulics, and Automation product lines.
- **Core Calculations**:
  - **Material Consumption & Variance**: Compares actual material consumed against theoretical BOM consumption (`actual_production * material_per_unit`).
  - **Inventory Balance**: `Opening Stock + Material Received - Material Consumed`.
  - **Stock Availability (%)**: Coverage of pending customer order material requirements by current closing stock.
  - **Production Achievement (%)**: `(Actual Production / Planned Production) * 100`.
  - **Material Shortage**: Uncovered raw material deficit needed to fulfill pending orders (`max(0, Pending Order Demand - Closing Stock)`).
  - **Inventory Utilization (%)**: Share of available material converted during the production period and warehouse capacity saturation.
- **Automated Low-Stock & Delay Alerts**: Flags SKUs breaching reorder levels (`closing_stock <= reorder_level`) and quantifies production delay exposure based on supplier lead times.
- **Dual Interfaces**:
  - **Interactive Web Dashboard** (React + TypeScript + SVG Analytics + Live What-If Simulator).
  - **Python Portfolio Suite** (`app.py` for Streamlit & `analysis.py` for Pandas + Matplotlib batch reporting and PNG chart generation).

## Quick Start (Python Environment)

```bash
pip install -r requirements.txt

# Option A: Run batch analysis and generate Matplotlib PNG screenshots
python analysis.py

# Option B: Launch interactive Streamlit dashboard
streamlit run app.py
```

## Project Structure

- `simulated_production_inventory.csv` — Simulated manufacturing & raw material ledger
- `analysis.py` — Automated Pandas calculation engine + Matplotlib 4-panel dashboard PNG exporter
- `app.py` — Interactive Streamlit dashboard with filters, KPI strip, alerts, and recommendations
- `PROJECT_DOCUMENTATION.md` — Full data dictionary, mathematical formulas, and operational recommendations
- `requirements.txt` — Python package dependencies
