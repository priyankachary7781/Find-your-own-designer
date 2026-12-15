import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./SmartCalendar.css";

const dressTypes = ["Blouse", "Kurta", "Saree", "Gown", "Jacket"];
const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatFullDate = (key) => {
  if (!key) return "\u2014";
  const date = new Date(`${key}T00:00:00`);
  return date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
};

const formatShortDate = (key) => {
  if (!key) return "\u2014";
  const date = new Date(`${key}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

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
  const [error, setError] = useState(null);
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [reloadTick, setReloadTick] = useState(0);

  const tailorId = JSON.parse(localStorage.getItem("authUser") || "{}").id;

  useEffect(() => {
    if (!tailorId) return;
    let active = true;
    const from = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-01`;
    setLoading(true);
    setError(null);
    api.get(`/calendar/slots/${tailorId}?from=${from}&days=42`)
      .then((result) => {
        if (!active) return;
        setSlots(Object.fromEntries((result.slots || []).map((slot) => [slot.date, slot])));
        if (typeof result.maxDailyOrders === "number") setMaxDailyOrders(result.maxDailyOrders);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Unable to load calendar availability");
          toast.error(err.message || "Unable to load calendar availability");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tailorId, currentMonth, reloadTick]);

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

  const todayKey = toDateKey(new Date());
  const selectedSlot = slots[selectedDateKey] || null;
  const selectedScheduled = selectedSlot ? selectedSlot.scheduledOrders || 0 : 0;
  const selectedBusy = selectedSlot ? !selectedSlot.available : false;
  const remainingCapacity = Math.max(0, (maxDailyOrders || 0) - selectedScheduled);

  const upcomingBusyDays = useMemo(() => {
    const today = toDateKey(new Date());
    return Object.values(slots)
      .filter((slot) => !slot.available && slot.date >= today)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .slice(0, 6);
  }, [slots]);

  const monthBusyCount = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-`;
    return Object.values(slots).filter((slot) => slot.date.startsWith(prefix) && !slot.available).length;
  }, [slots, currentMonth]);

  const monthScheduledTotal = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-`;
    return Object.values(slots)
      .filter((slot) => slot.date.startsWith(prefix))
      .reduce((sum, slot) => sum + (slot.scheduledOrders || 0), 0);
  }, [slots, currentMonth]);

  const handleSelectDay = (day) => {
    const key = dateKeyFor(day);
    if (key) setSelectedDateKey(key);
  };

  return (
    <div className="page-content smart-calendar-page">
      <header className="smart-calendar-header">
        <div className="smart-calendar-header-inner">
          <h1 className="smart-calendar-title">Smart Calendar</h1>
          <p className="smart-calendar-subtitle">
            Configure your daily workload and review availability for the month.
          </p>
        </div>
      </header>

      {error && (
        <div className="smart-calendar-error">
          <p>{error}</p>
          <button className="retry-button" onClick={() => setReloadTick((tick) => tick + 1)}>
            Try Again
          </button>
        </div>
      )}

      <div className="calendar-layout">
        <section className="calendar-main">
          <div className="calendar-view">
            <div className="calendar-header">
              <button className="nav-btn" onClick={() => navigateMonth(-1)} aria-label="Previous month">
                &#8592;
              </button>
              <div className="calendar-title">{monthLabel}</div>
              <button className="nav-btn" onClick={() => navigateMonth(1)} aria-label="Next month">
                &#8594;
              </button>
            </div>

            <div className="calendar-legend">
              <span className="legend-pill available">Available</span>
              <span className="legend-pill busy">Fully Booked</span>
              <span className="legend-pill today">Today</span>
            </div>

            {loading && (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Loading availability&hellip;</p>
              </div>
            )}

            <div className="calendar-grid">
              {weekdayLabels.map((day) => (
                <div key={day} className="calendar-weekday">
                  {day}
                </div>
              ))}
              {monthDays.map((day, index) => {
                const key = dateKeyFor(day);
                const slot = key ? slots[key] : null;
                const scheduled = slot ? slot.scheduledOrders || 0 : 0;
                const busy = isBusy(day);
                const isToday = key === todayKey;
                const isSelected = key === selectedDateKey;
                const dotCount = Math.min(3, scheduled);

                return (
                  <button
                    key={index}
                    type="button"
                    disabled={!day}
                    onClick={() => handleSelectDay(day)}
                    className={[
                      "calendar-day",
                      day ? (busy ? "busy" : "available") : "empty",
                      isToday ? "today" : "",
                      isSelected ? "selected" : "",
                    ].filter(Boolean).join(" ")}
                    title={slot ? `${scheduled} scheduled order${scheduled === 1 ? "" : "s"}` : undefined}
                    aria-label={day ? formatShortDate(key) : undefined}
                    aria-pressed={isSelected || undefined}
                  >
                    {day ? (
                      <>
                        <span className="day-number">{day}</span>
                        {dotCount > 0 && (
                          <span className="day-dots" aria-hidden="true">
                            {Array.from({ length: dotCount }).map((_, dotIndex) => (
                              <span key={dotIndex} className="day-dot"></span>
                            ))}
                          </span>
                        )}
                      </>
                    ) : ""}
                  </button>
                );
              })}
            </div>

            <div className="calendar-month-stats">
              <span className="month-stat">
                <span className="month-stat-label">Fully Booked Days</span>
                <span className="month-stat-value">{monthBusyCount}</span>
              </span>
              <span className="month-stat">
                <span className="month-stat-label">Orders This Month</span>
                <span className="month-stat-value">{monthScheduledTotal}</span>
              </span>
              <span className="month-stat">
                <span className="month-stat-label">Daily Capacity</span>
                <span className="month-stat-value">{maxDailyOrders}</span>
              </span>
            </div>
          </div>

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
              <p className="config-hint">How many orders you can accept in a single day.</p>
            </div>

            <div className="product-config">
              <h3 className="config-heading">Days per Product</h3>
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
              {saving ? "Saving\u2026" : "Save Changes"}
            </button>
          </div>
        </section>

        <aside className="calendar-side">
          <section className="day-details">
            <p className="day-details-label">Selected Day</p>
            <h3 className="day-details-date">{formatFullDate(selectedDateKey)}</h3>

            <span className={`day-status-badge ${selectedSlot ? (selectedBusy ? "busy" : "available") : "unknown"}`}>
              {!selectedSlot ? "No availability data" : selectedBusy ? "Fully Booked" : "Available"}
            </span>

            <div className="day-details-rows">
              <div className="day-detail-row">
                <span className="day-detail-label">Scheduled Orders</span>
                <span className="day-detail-value">{selectedScheduled}</span>
              </div>
              <div className="day-detail-row">
                <span className="day-detail-label">Daily Capacity</span>
                <span className="day-detail-value">{maxDailyOrders}</span>
              </div>
              <div className="day-detail-row">
                <span className="day-detail-label">Remaining Capacity</span>
                <span className="day-detail-value">{remainingCapacity}</span>
              </div>
            </div>

            <div className="capacity-bar" role="img" aria-label={`Capacity usage: ${selectedScheduled} of ${maxDailyOrders}`}>
              <div
                className="capacity-bar-fill"
                style={{ width: `${maxDailyOrders > 0 ? Math.min(100, (selectedScheduled / maxDailyOrders) * 100) : 0}%` }}
              ></div>
            </div>
          </section>

          <section className="upcoming-days">
            <div className="upcoming-header">
              <h3 className="upcoming-title">Upcoming Fully Booked Days</h3>
              <p className="upcoming-subtitle">Days at full capacity from your calendar data.</p>
            </div>

            {upcomingBusyDays.length === 0 ? (
              <div className="upcoming-empty">
                <p>No fully booked days coming up.</p>
                <span>Your upcoming schedule is open.</span>
              </div>
            ) : (
              <ul className="upcoming-list">
                {upcomingBusyDays.map((slot) => (
                  <li key={slot.date}>
                    <button
                      type="button"
                      className={`upcoming-item ${slot.date === selectedDateKey ? "selected" : ""}`}
                      onClick={() => setSelectedDateKey(slot.date)}
                    >
                      <span className="upcoming-date">{formatShortDate(slot.date)}</span>
                      <span className="upcoming-count">
                        {slot.scheduledOrders} order{slot.scheduledOrders === 1 ? "" : "s"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
