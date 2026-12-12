# 🏭 Production Planning & Inventory Tracking System
<img width="1904" height="861" alt="Screenshot 2026-12-12 125202" src="https://github.com/user-attachments/assets/0f2eb62b-493c-448f-aa48-041278c60701" />
<img width="1920" height="854" alt="Screenshot 2026-12-12 125247" src="https://github.com/user-attachments/assets/0e3b3d49-e580-408c-8f83-4d0bab1ed595" />
<img width="1901" height="863" alt="Screenshot 2026-12-12 125323" src="https://github.com/user-attachments/assets/9fa70be8-3a25-4fd9-bd99-a8ad6b3f3c7d" />

### Manufacturing Operations Analytics | Python | Streamlit | Pandas | Plotly

A data-driven manufacturing operations system designed to monitor production targets, track raw material inventory, analyze material consumption, identify stock shortages, and support efficient production planning.

This project demonstrates how production and inventory data can be transformed into actionable operational insights through interactive dashboards, automated calculations, inventory monitoring, and data visualization.

> **Project data notice:** This project uses simulated manufacturing and inventory data for demonstration and analytical purposes. It is not connected to a real factory, ERP, MES, or warehouse management system.

---

## 📌 Project Overview

Efficient manufacturing operations require coordination between production planning, raw material availability, inventory management, and daily output targets.

This project provides a centralized analytical interface for monitoring these activities. It helps users understand whether sufficient materials are available to meet production requirements, identify potential shortages, monitor inventory levels, and evaluate production performance.

The system is designed around practical manufacturing operations scenarios, with an emphasis on visibility, accuracy, resource utilization, and operational decision-making.

## 🎯 Key Objectives

- Monitor planned versus actual production quantities.
- Track raw material availability and consumption.
- Maintain visibility into opening and closing inventory balances.
- Identify low-stock materials and potential shortages.
- Monitor production target achievement.
- Analyze material utilization and inventory movement.
- Support production planning through data-driven insights.
- Improve visibility into potential operational delays.

## ✨ Key Features

### 1. Production Performance Monitoring
- Planned versus actual production tracking.
- Production achievement percentage.
- Daily and product-wise production analysis.
- Pending production and order monitoring.
- Production performance visualizations.

### 2. Inventory Management
- Opening stock monitoring.
- Material receipt tracking.
- Material consumption analysis.
- Closing inventory calculations.
- Product and material-wise inventory visibility.

### 3. Automated Stock Shortage Detection
- Reorder-level monitoring.
- Low-stock identification.
- Material shortage alerts.
- Inventory availability analysis.
- Potential production disruption identification.

### 4. Material Consumption Analysis
- Raw material consumption tracking.
- Inventory utilization analysis.
- Material requirement visibility.
- Identification of high-consumption materials.
- Inventory movement analysis.

### 5. Interactive Analytics Dashboard
- Production and inventory KPIs.
- Interactive charts and visualizations.
- Product-wise and material-wise analysis.
- Filters for exploring operational data.
- Visual identification of inventory risks.

## 📊 Operational Metrics

The system is designed to monitor the following metrics:

| Metric | Purpose |
|---|---|
| Production Achievement | Measures actual production against planned production |
| Material Consumption | Tracks raw materials used in production |
| Closing Stock | Measures remaining inventory |
| Stock Availability | Evaluates available material quantities |
| Reorder Status | Identifies inventory below reorder levels |
| Material Shortage | Highlights insufficient inventory |
| Inventory Utilization | Measures material usage relative to available stock |
| Pending Production | Tracks outstanding production requirements |

## 🧮 Core Calculations

**Closing Stock**

`Opening Stock + Material Received - Material Consumed`

**Production Achievement (%)**

`(Actual Production / Planned Production) × 100`

**Material Shortage**

`Maximum(0, Required Material - Available Material)`

**Inventory Utilization (%)**

`(Material Consumed / Available Material) × 100`

*Note: The exact denominator used for inventory utilization should follow the implementation's calculation logic.*

## 🏗️ System Workflow

1. Load simulated production and inventory records.
2. Process production quantities and inventory movements.
3. Calculate material consumption and closing stock.
4. Compare inventory balances against reorder levels.
5. Identify low-stock conditions and potential shortages.
6. Calculate production performance metrics.
7. Generate interactive dashboards and operational insights.

## 🛠️ Technology Stack

| Technology | Application |
|---|---|
| Python | Core application logic |
| Pandas | Data processing and analysis |
| Streamlit | Interactive dashboard |
| Plotly | Interactive data visualization |
| CSV | Simulated production and inventory datasets |

## 📁 Suggested Project Structure

```text
production-planning-inventory-tracking/
│
├── app.py
├── production_planning.py
├── requirements.txt
│
├── data/
│   ├── production_data.csv
│   └── inventory_data.csv
│
├── deliverables/
│   ├── production_analysis_report.md
│   └── sample_outputs/
│
├── screenshots/
│   ├── dashboard.png
│   ├── inventory_analysis.png
│   └── production_performance.png
│
├── README.md
└── LICENSE
```

*The structure above is a suggested organization; adjust filenames to match the actual repository.*

## 🚀 Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/jiten54/production-planning-inventory-tracking.git
```

### 2. Navigate to the project directory

```bash
cd production-planning-inventory-tracking
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

Activate it:

**Windows**
```bash
venv\Scripts\activate
```

**Linux / macOS**
```bash
source venv/bin/activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Run the application

```bash
streamlit run app.py
```

Open the local URL displayed in your terminal.

## 💡 Manufacturing Applications

The project demonstrates analytical workflows relevant to:

- Production planning and scheduling.
- Raw material inventory monitoring.
- Manufacturing resource utilization.
- Stock shortage prevention.
- Production target monitoring.
- Inventory control and operational reporting.
- Manufacturing process coordination.

## 🔍 Learning Outcomes

Through this project, the following concepts are demonstrated:

- Manufacturing production planning fundamentals.
- Inventory movement and stock reconciliation.
- Material consumption calculations.
- Production target and output analysis.
- Reorder-level monitoring.
- Data-driven operational decision-making.
- Dashboard development and analytical reporting.

## ⚠️ Data & Implementation Disclaimer

All manufacturing records, production quantities, material consumption values, inventory balances, and operational scenarios are simulated.

This project is an independent portfolio demonstration. It does not represent actual factory deployment, real production records, certified manufacturing procedures, or integration with an enterprise ERP/MES platform.

## 👨‍💻 Author

**Jiten Moni Das**

- GitHub: https://github.com/jiten54
- LinkedIn: https://www.linkedin.com/in/jiten-moni-das-01b3a032b/

---

**Production Planning & Inventory Tracking System — Turning manufacturing data into operational visibility.**
