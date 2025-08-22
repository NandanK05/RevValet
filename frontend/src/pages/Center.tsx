import { useEffect, useState } from "react";
import { api } from "../lib/api";
export default function Center() {
  const [centerId, setCenterId] = useState("center-1");
  const [bookings, setBookings] = useState<any[]>([]);
  async function load() {
    setBookings((await api(`/bookings?centerId=${centerId}`)).bookings);
  }
  async function setStatus(bookingId: string, status: string) {
    await api(`/centers/${centerId}/bookings/${bookingId}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    load();
  }
  useEffect(() => {
    load();
  }, [centerId]);
  return (
    <div className="row">
      <div className="card" style={{ flex: "1 1 320px" }}>
        <h3>Center Panel</h3>
        <select
          className="input"
          value={centerId}
          onChange={(e) => setCenterId(e.target.value)}
        >
          <option value="center-1">Metro Motors Service</option>
          <option value="center-2">Prime Auto Care</option>
        </select>
        <button
          className="button secondary"
          style={{ marginTop: 8 }}
          onClick={load}
        >
          Refresh
        </button>
      </div>
      <div className="card" style={{ flex: "2 1 540px" }}>
        <h3>Bookings at this Center</h3>
        {bookings.length === 0 && (
          <small className="muted">No bookings yet</small>
        )}
        {bookings.map((b: any) => (
          <div key={b.id} className="card">
            <div>
              <strong>{b.status}</strong> — {b.id.slice(0, 8)}
            </div>
            <div>
              Pickup OTP: <strong>{b.pickupOtp}</strong> | Drop OTP:{" "}
              <strong>{b.dropOtp}</strong>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button
                className="button"
                onClick={() => setStatus(b.id, "Servicing")}
              >
                Mark Servicing
              </button>
              <button
                className="button"
                onClick={() => setStatus(b.id, "Ready")}
              >
                Mark Ready (creates Drop task)
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
