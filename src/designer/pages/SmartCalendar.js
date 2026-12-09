import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./SmartCalendar.css";

const dressTypes = ["Blouse", "Kurta", "Saree", "Gown", "Jacket"];

export default function SmartCalendar() {
  const [maxDailyOrders, setMaxDailyOrders] = useState(4);
  const [daysPerProduct, setDaysPerProduct] = useState({
    Blouse: 2,
    Kurta: 4,
    Saree: 5,
    Gown: 7,
    Jacket: 3,
  });
  const [currentMonth, setCurrentMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [slots, setSlots] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const tailorId = JSON.parse(localStorage.getItem("authUser") || "{}").id;

  useEffect(() => {
    if (!tailorId) return;
    let active = true;
    const from = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-01`;
    setLoading(true);
    api.get(`/calendar/slots/${tailorId}?from=${from}&days=42`)
      .then((result) => {
        if (!active) return;
        setSlots(Object.fromEntries(result.slots.map((slot) => [slot.date, slot])));
        setMaxDailyOrders(result.maxDailyOrders);
      })
      .catch((error) => toast.error(error.message || "Unable to load calendar availability"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tailorId, currentMonth]);

  const monthDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(day);
    }

    return days;
  }, [currentMonth]);

  const dateKeyFor = (day) => {
    if (!day) return false;
    return `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  const isBusy = (day) => day && slots[dateKeyFor(day)] && !slots[dateKeyFor(day)].available;

  const handleChange = (product, value) => {
    setDaysPerProduct((prev) => ({
      ...prev,
      [product]: parseInt(value, 10) || 0,
    }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await api.put("/profile", { maxDailyOrders });
      toast.success("Calendar capacity saved");
    } catch (error) {
      toast.error(error.message || "Unable to save calendar settings");
    } finally {
      setSaving(false);
    }
  };

  const navigateMonth = (delta) => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1)
    );
  };

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="page-content smart-calendar-page">
      <h2 className="page-title">Smart Calendar</h2>
      <p className="page-subtitle">
        Configure your daily workload and review availability for the month.
      </p>

      <div className="calendar-config">
        <div className="config-item">
          <label htmlFor="max-orders">Max Daily Orders</label>
          <input
            id="max-orders"
            type="number"
            min="1"
            value={maxDailyOrders}
            onChange={(e) => setMaxDailyOrders(parseInt(e.target.value, 10) || 1)}
            className="config-input"
          />
        </div>

        <div className="product-config">
          <h3>Days per Product</h3>
          <div className="product-grid">
            {dressTypes.map((type) => (
              <div key={type} className="product-row">
                <label htmlFor={`days-${type}`}>{type}</label>
                <input
                  id={`days-${type}`}
                  type="number"
                  min="1"
                  value={daysPerProduct[type]}
                  onChange={(e) => handleChange(type, e.target.value)}
                  className="config-input small"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          className="save-changes-btn"
          onClick={saveSettings}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="calendar-view">
        <div className="calendar-header">
          <button className="nav-btn" onClick={() => navigateMonth(-1)}>
            ← Prev
          </button>
          <div className="calendar-title">{monthLabel}</div>
          <button className="nav-btn" onClick={() => navigateMonth(1)}>
            Next →
          </button>
        </div>

        <div className="calendar-legend">
          <span className="legend-pill available">Available</span>
          <span className="legend-pill busy">Busy</span>
        </div>
        {loading && <p>Loading availability...</p>}

        <div className="calendar-grid">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="calendar-weekday">
              {day}
            </div>
          ))}
          {monthDays.map((day, index) => (
            <div
              key={index}
              className={`calendar-day ${day ? (isBusy(day) ? 'busy' : 'available') : 'empty'}`}
              title={day && slots[dateKeyFor(day)] ? `${slots[dateKeyFor(day)].scheduledOrders} scheduled orders` : undefined}
            >
              {day || ""}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
