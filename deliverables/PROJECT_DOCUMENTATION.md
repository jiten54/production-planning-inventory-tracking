# Project Documentation: Production Planning & Inventory Management System

**Disclaimer:** Every record, SKU identifier, material quantity, cost, and supplier lead time in this project is **simulated** to model realistic manufacturing planning and inventory control mechanics.

---

## 1. Business Problem & Analyst Perspective

In discrete and batch manufacturing, misaligned material replenishment and production scheduling create two expensive failure modes:
1. **Line Starvation & Late Orders:** When raw material closing stock drops below reorder points or fails to cover pending orders, production lines stall, achievement falls below target, and customer shipments slip.
2. **Excess Working Capital:** Over-ordering low-turnover materials saturates warehouse capacity and ties up cash without improving throughput.

This system unifies **MRP (Material Requirements Planning)** calculations with **Shop-Floor Production Tracking** so planners can immediately detect shortages, quantify delay risk, and act on prioritized recommendations.

---

## 2. Data Dictionary (`simulated_production_inventory.csv`)

| Column | Type | Unit / Format | Description |
| :--- | :--- | :--- | :--- |
| `product_id` | String | `PRD-XXX` | Unique finished-good SKU identifier |
| `product_name` | String | Text | Manufactured assembly or component name |
| `product_line` | String | Category | Manufacturing division (`Fluid Control`, `Powertrain`, `Hydraulics`, `Automation`) |
| `raw_material_name` | String | Text | Primary critical raw material or sub-component |
| `unit` | String | `kg`, `pcs`, `m`, `L` | Standard unit of measure for the raw material |
| `opening_stock` | Numeric | Material Units | Inventory on hand at period start |
| `material_received` | Numeric | Material Units | Inbound supplier deliveries booked during period |
| `material_consumed` | Numeric | Material Units | Raw material issued and consumed on the shop floor |
| `closing_stock` | Numeric | Material Units | Ending inventory (`Opening + Received - Consumed`) |
| `planned_production` | Numeric | Finished Units | Master Production Schedule (MPS) target output |
| `actual_production` | Numeric | Finished Units | Verified completed units produced |
| `pending_orders` | Numeric | Finished Units | Open confirmed customer orders awaiting fulfillment |
| `reorder_level` | Numeric | Material Units | Minimum threshold triggering a replenishment PO |
| `material_per_unit` | Numeric | Ratio | Bill of Materials (BOM) raw material required per finished unit |
| `max_stock_capacity` | Numeric | Material Units | Maximum allocated storage bin/rack capacity |
| `supplier_lead_time_days` | Integer | Days | Standard replenishment lead time from primary vendor |
| `unit_cost_usd` | Float | USD | Simulated standard unit material cost |
| `data_origin` | String | `SIMULATED` | Explicit simulation flag |

---

## 3. Calculation Methodology & KPI Formulas

1. **Inventory Balance:**
   $$\text{Inventory Balance} = \text{Opening Stock} + \text{Material Received} - \text{Material Consumed}$$
2. **Material Consumption & Yield Variance:**
   $$\text{Consumption Variance} = \text{Material Consumed} - (\text{Actual Production} \times \text{Material per Unit})$$
3. **Stock Availability (%):**
   $$\text{Pending Order Material Requirement} = \text{Pending Orders} \times \text{Material per Unit}$$
   $$\text{Stock Availability (\%)} = \min\left(100,\; \frac{\text{Closing Stock}}{\text{Pending Order Material Requirement}} \times 100\right)$$
4. **Production Achievement (%):**
   $$\text{Production Achievement (\%)} = \frac{\text{Actual Production}}{\text{Planned Production}} \times 100$$
5. **Material Shortage (Units):**
   $$\text{Material Shortage} = \max\left(0,\; (\text{Pending Orders} \times \text{Material per Unit}) - \text{Closing Stock}\right)$$
6. **Inventory Utilization (%):**
   $$\text{Consumption Utilization (\%)} = \frac{\text{Material Consumed}}{\text{Opening Stock} + \text{Material Received}} \times 100$$
   $$\text{Warehouse Capacity Utilization (\%)} = \frac{\text{Closing Stock}}{\text{Max Stock Capacity}} \times 100$$

---

## 4. Operational Risk Classification

- **Critical Shortage:** `Material Shortage > 0` — Closing stock cannot fulfill pending customer orders; immediate production delay risk equal to supplier lead time.
- **Low Stock Alert:** `Closing Stock <= Reorder Level` (and `Material Shortage == 0`) — Pending orders are covered, but safety stock buffer is breached.
- **Production Delay:** `Production Achievement < 85%` without a current stockout — Indicates throughput, scrap, or machine downtime constraints.
- **Healthy:** `Closing Stock > Reorder Level` and `Production Achievement >= 85%`.

---

## 5. Practical Recommendations for Inventory Control & Production Planning

1. **Dual-Threshold Reorder Policy (Min–Max + Lead-Time Buffer):** Upgrade static reorder levels for long-lead items (`>10 days` lead time such as `316L Stainless Steel Bar` and `Viton O-Rings`) to factor in demand variability during transit.
2. **Expedite & Split-Shipment Protocol:** For SKUs in Critical Shortage, trigger partial air/expedited deliveries covering 7 days of pending orders while standard ocean/ground freight replenishes safety stock.
3. **Dynamic Master Schedule Resequencing:** Reallocate shift hours from material-starved lines to `Healthy` lines (`PRD-102`, `PRD-104`, `PRD-110`) to maintain overall plant OEE and labor utilization.
4. **ABC-XYZ Inventory Review:** Audit high-capacity items (`PRD-114` at >75% warehouse capacity) to tighten order lot sizes and free working capital.
