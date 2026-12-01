from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime, timedelta
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("ecotrack.db")
app = FastAPI(title="EcoTrack API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"]
)

# Illustrative average factors in kg CO2e. Real-world emissions vary by region/provider.
FACTORS = {
    "transport": {"car": 0.192, "motorbike": 0.103, "bus": 0.105, "train": 0.041, "flight": 0.255, "walk_cycle": 0.0},
    "energy": {"electricity": 0.716, "lpg": 2.98, "natural_gas": 2.0},
    "food": {"beef_lamb": 27.0, "chicken": 6.9, "vegetarian": 2.0, "vegan": 1.5, "dairy": 3.2},
    "shopping": {"clothing": 15.0, "electronics": 80.0, "household": 12.0}
}
UNITS = {
    "transport": {"car":"km", "motorbike":"km", "bus":"km", "train":"km", "flight":"km", "walk_cycle":"km"},
    "energy": {"electricity":"kWh", "lpg":"kg", "natural_gas":"m³"},
    "food": {"beef_lamb":"servings", "chicken":"servings", "vegetarian":"servings", "vegan":"servings", "dairy":"servings"},
    "shopping": {"clothing":"items", "electronics":"items", "household":"items"}
}

def connect():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS activities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            activity_date TEXT NOT NULL,
            category TEXT NOT NULL,
            activity_type TEXT NOT NULL,
            quantity REAL NOT NULL,
            unit TEXT NOT NULL,
            emissions REAL NOT NULL,
            note TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )""")
        con.execute("""CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY CHECK (id=1),
            weekly_target REAL NOT NULL
        )""")
        con.execute("INSERT OR IGNORE INTO goals(id, weekly_target) VALUES(1, 35.0)")

@app.on_event("startup")
def startup():
    init_db()

class ActivityIn(BaseModel):
    activity_date: date
    category: str
    activity_type: str
    quantity: float = Field(gt=0, le=100000)
    note: str = Field(default="", max_length=180)

class GoalIn(BaseModel):
    weekly_target: float = Field(gt=0, le=10000)

def serialize(row):
    return {k: row[k] for k in row.keys()}

def compute_emissions(category, activity_type, quantity):
    if category not in FACTORS or activity_type not in FACTORS[category]:
        raise HTTPException(400, "Unsupported activity type for this category.")
    return round(FACTORS[category][activity_type] * quantity, 3), UNITS[category][activity_type]

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "EcoTrack API"}

@app.get("/api/options")
def options():
    return {"factors": FACTORS, "units": UNITS}

@app.post("/api/activities")
def add_activity(item: ActivityIn):
    emissions, unit = compute_emissions(item.category, item.activity_type, item.quantity)
    with connect() as con:
        cur = con.execute(
            """INSERT INTO activities(activity_date,category,activity_type,quantity,unit,emissions,note,created_at)
               VALUES(?,?,?,?,?,?,?,?)""",
            (item.activity_date.isoformat(), item.category, item.activity_type, item.quantity,
             unit, emissions, item.note, datetime.utcnow().isoformat())
        )
        row = con.execute("SELECT * FROM activities WHERE id=?", (cur.lastrowid,)).fetchone()
    return serialize(row)

@app.get("/api/activities")
def list_activities(limit: int = 100):
    limit = max(1, min(limit, 500))
    with connect() as con:
        rows = con.execute("SELECT * FROM activities ORDER BY activity_date DESC, id DESC LIMIT ?", (limit,)).fetchall()
    return [serialize(r) for r in rows]

@app.delete("/api/activities/{activity_id}")
def delete_activity(activity_id: int):
    with connect() as con:
        cur = con.execute("DELETE FROM activities WHERE id=?", (activity_id,))
        if cur.rowcount == 0:
            raise HTTPException(404, "Activity not found.")
    return {"deleted": True, "id": activity_id}

@app.put("/api/goals")
def update_goal(goal: GoalIn):
    with connect() as con:
        con.execute("UPDATE goals SET weekly_target=? WHERE id=1", (goal.weekly_target,))
    return {"weekly_target": goal.weekly_target}

@app.get("/api/dashboard")
def dashboard():
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    with connect() as con:
        all_rows = con.execute("SELECT * FROM activities ORDER BY activity_date ASC").fetchall()
        goal = con.execute("SELECT weekly_target FROM goals WHERE id=1").fetchone()["weekly_target"]
    rows = [serialize(r) for r in all_rows]
    total = sum(r["emissions"] for r in rows)
    week_rows = [r for r in rows if r["activity_date"] >= week_start.isoformat()]
    month_rows = [r for r in rows if r["activity_date"] >= month_start.isoformat()]
    week_total = sum(r["emissions"] for r in week_rows)
    month_total = sum(r["emissions"] for r in month_rows)
    categories = {}
    for r in rows:
        categories[r["category"]] = categories.get(r["category"], 0) + r["emissions"]
    last7 = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        value = sum(r["emissions"] for r in rows if r["activity_date"] == d.isoformat())
        last7.append({"date": d.strftime("%a"), "full_date": d.isoformat(), "emissions": round(value, 2)})
    tips = []
    if categories.get("transport", 0) > 0:
        tips.append("Try combining short trips or replacing one car journey with public transport, walking, or cycling.")
    if categories.get("energy", 0) > 0:
        tips.append("Switch off idle appliances and check whether efficient lighting can reduce electricity use.")
    if categories.get("food", 0) > 0:
        tips.append("Consider adding a few plant-forward meals to your weekly routine.")
    if categories.get("shopping", 0) > 0:
        tips.append("Repair, reuse, or buy second-hand before purchasing new items.")
    if not tips:
        tips.append("Start by logging a commute, a meal, or your household electricity use.")
    return {
        "totals": {"all_time": round(total, 2), "this_week": round(week_total, 2),
                   "this_month": round(month_total, 2), "activity_count": len(rows)},
        "weekly_target": goal,
        "weekly_progress_pct": round(min(100, week_total / goal * 100), 1),
        "categories": [{"category": k, "emissions": round(v, 2)} for k, v in categories.items()],
        "daily": last7,
        "recent": list(reversed(rows[-6:])),
        "tips": tips
    }

@app.post("/api/demo")
def load_demo():
    with connect() as con:
        count = con.execute("SELECT COUNT(*) FROM activities").fetchone()[0]
        if count:
            return {"loaded": False, "message": "Your database already contains activities. Clear them manually if you want a fresh demo."}
        samples = [
            (0,"transport","car",8,"Commute to campus"),
            (0,"food","vegetarian",2,"Lunch"),
            (1,"energy","electricity",4,"Home electricity"),
            (1,"transport","bus",12,"Bus trip"),
            (2,"food","chicken",1,"Dinner"),
            (2,"shopping","clothing",1,"T-shirt"),
            (3,"transport","motorbike",6,"Short ride"),
            (3,"food","vegan",2,"Plant-based meals"),
            (4,"energy","electricity",5,"Home electricity"),
            (5,"transport","train",18,"Weekend travel"),
            (5,"food","beef_lamb",1,"Dinner out"),
            (6,"shopping","household",1,"Household purchase")
        ]
        for offset, cat, typ, qty, note in samples:
            d = date.today() - timedelta(days=offset)
            emission, unit = compute_emissions(cat, typ, qty)
            con.execute("""INSERT INTO activities(activity_date,category,activity_type,quantity,unit,emissions,note,created_at)
                VALUES(?,?,?,?,?,?,?,?)""",
                (d.isoformat(), cat, typ, qty, unit, emission, note, datetime.utcnow().isoformat()))
    return {"loaded": True, "message": "Sample activities added."}

@app.delete("/api/activities")
def clear_activities():
    with connect() as con:
        con.execute("DELETE FROM activities")
    return {"cleared": True}
