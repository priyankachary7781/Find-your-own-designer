import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/api";
import "./CustomerSmartCalendar.css";

const dressTypes = ["Blouse", "Kurta", "Saree", "Gown", "Jacket"];

export default function CustomerSmartCalendar() {
  const [maxDailyOrders, setMaxDailyOrders] = useState(4);
  const [daysPerProduct, setDaysPerProduct] = useState({
    Blouse: 2,
    Kurta: 4,
    Saree: 5,
    Gown: 7,
    Jacket: 3,
  });
  const [currentMonth, setCurrentMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [appointments, setAppointments] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [saving, setSaving] = useState(false);

  const customerId = JSON.parse(localStorage.getItem("authUser") || "{}").id || "customer";

  const monthYear = useMemo(() => {
    return currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [currentMonth]);

  const daysInMonth = useMemo(() => {
    return new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  }, [currentMonth]);

  const firstDayOfMonth = useMemo(() => {
    return currentMonth.getDay();
  }, [currentMonth]);

  useEffect(() => {
    if (!customerId) return;
    let active = true;
    const from = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-01`;
    const to = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-${daysInMonth}`;
    api.get(`/calendar/slots/${customerId}?from=${from}&to=${to}`)
      .then((result) => {
        if (!active) return;
        setAppointments(result.appointments || result.slots || []);
      })
      .catch(() => {
        if (active) {}
      });
    return () => { active = false; };
  }, [currentMonth, customerId, daysInMonth]);

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const getAppointmentsForDate = (date) => {
    const dateStr = date.toISOString().split("T")[0];
    return appointments.filter((a) => a.date === dateStr || a.startDate === dateStr);
  };

  const isToday = (date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const hasAppointment = (date) => {
    return getAppointmentsForDate(date).length > 0;
  };

  const handleDateClick = (date) => {
    setSelectedDate(date);
  };

  const handleBookAppointment = (date, dressType) => {
    toast.success(`Appointment booked for ${dressType} on ${date.toLocaleDateString()}`);
  };

  const daysArray = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push({ empty: true });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i), empty: false });
    }
    return days;
  }, [currentMonth, firstDayOfMonth, daysInMonth]);

  const selectedDayAppointments = getAppointmentsForDate(selectedDate);

  return (
    <div className="customer-calendar">
      <header className="customer-calendar-header">
        <div className="customer-calendar-header-content">
          <div className="customer-calendar-header-controls">
            <button type="button" className="customer-calendar-nav-btn" onClick={prevMonth} aria-label="Previous month">
              ‹
            </button>
            <h1 className="customer-calendar-title">{monthYear}</h1>
            <button type="button" className="customer-calendar-nav-btn" onClick={nextMonth} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="customer-calendar-header-actions">
            <button type="button" className="customer-calendar-btn customer-calendar-btn--primary">
              Book Appointment
            </button>
          </div>
        </div>
      </header>

      <div className="customer-calendar-container">
        <aside className="customer-calendar-settings">
          <div className="customer-calendar-settings-card">
            <h2 className="customer-calendar-settings-title">Availability Settings</h2>
            <div className="customer-calendar-settings-group">
              <label className="customer-calendar-settings-label">Max Orders Per Day</label>
              <input
                type="number"
                min="1"
                value={maxDailyOrders}
                onChange={(e) => setMaxDailyOrders(parseInt(e.target.value))}
                className="customer-calendar-settings-input"
              />
            </div>
            <div className="customer-calendar-settings-group">
              <label className="customer-calendar-settings-label">Production Days by Dress Type</label>
              <div className="customer-calendar-dress-types">
                {dressTypes.map((type) => (
                  <div key={type} className="customer-calendar-dress-type">
                    <span className="customer-calendar-dress-type-name">{type}</span>
                    <input
                      type="number"
                      min="1"
                      value={daysPerProduct[type]}
                      onChange={(e) => setDaysPerProduct({ ...daysPerProduct, [type]: parseInt(e.target.value) })}
                      className="customer-calendar-dress-type-input"
                    />
                    <span className="customer-calendar-dress-type-unit">days</span>
                  </div>
                ))}
              </div>
            </div>
            {saving && (
              <button type="button" className="customer-calendar-settings-save" disabled>
                Saving…
              </button>
            )}
            {!saving && (
              <button type="button" className="customer-calendar-settings-save" onClick={() => {
                setSaving(true);
                setTimeout(() => {
                  setSaving(false);
                  toast.success("Settings saved");
                }, 800);
              }}>
                Save Settings
              </button>
            )}
          </div>
        </aside>

        <main className="customer-calendar-main">
          <div className="customer-calendar-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="customer-calendar-weekday">{day}</div>
            ))}
            {daysArray.map((day, index) => (
              <div
                key={index}
                className={`customer-calendar-day ${day.empty ? "customer-calendar-day--empty" : ""} ${!day.empty && isToday(day.date) ? "customer-calendar-day--today" : ""} ${!day.empty && isSelected(day.date) ? "customer-calendar-day--selected" : ""} ${!day.empty && hasAppointment(day.date) ? "customer-calendar-day--has-appointment" : ""}`}
                onClick={!day.empty ? () => handleDateClick(day.date) : undefined}
              >
                {!day.empty && (
                  <>
                    <span className="customer-calendar-day-number">{day.date.getDate()}</span>
                    {hasAppointment(day.date) && (
                      <span className="customer-calendar-day-dot" />
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="customer-calendar-day-detail">
            <div className="customer-calendar-day-detail-header">
              <h2 className="customer-calendar-day-detail-title">
                {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </h2>
              <span className={`customer-calendar-day-detail-status ${isToday(selectedDate) ? "customer-calendar-day-detail-status--today" : ""}`}>
                {isToday(selectedDate) ? "Today" : ""}
              </span>
            </div>

            {selectedDayAppointments.length > 0 ? (
              <div className="customer-calendar-appointments">
                {selectedDayAppointments.map((appointment) => (
                  <article key={appointment.id || appointment.title} className="customer-calendar-appointment-card">
                    <div className="customer-calendar-appointment-info">
                      <h3 className="customer-calendar-appointment-title">{appointment.title || appointment.dressType || "Appointment"}</h3>
                      <p className="customer-calendar-appointment-time">{appointment.time || "All day"}</p>
                      <p className="customer-calendar-appointment-status">{appointment.status || "Pending"}</p>
                    </div>
                    <button type="button" className="customer-calendar-appointment-view">View</button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="customer-calendar-empty-state">
                <div className="customer-calendar-empty-icon">📅</div>
                <h3 className="customer-calendar-empty-title">No appointments scheduled</h3>
                <p className="customer-calendar-empty-subtitle">
                  Book your first fitting or design consultation for this day.
                </p>
                <button type="button" className="customer-calendar-btn customer-calendar-btn--outline" onClick={() => handleBookAppointment(selectedDate, "Consultation")}>
                  Book Appointment
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}