import { useEffect, useState } from "react";
import { api } from "../lib/api";
export default function Driver() {
  const [driverId, setDriverId] = useState("driver-1");
  const [online, setOnline] = useState(true);
  const [tasks, setTasks] = useState<any[]>([]);
  const [pickupOtp, setPickupOtp] = useState("1234");
  const [dropOtp, setDropOtp] = useState("1234");
  async function refresh() {
    setTasks((await api(`/driver/${driverId}/tasks`)).tasks);
  }
  async function toggleOnline() {
    await api(`/drivers/${driverId}/online`, {
      method: "POST",
      body: JSON.stringify({ online: !online }),
    });
    setOnline((o) => !o);
  }
  async function startTask(id: string) {
    await api(`/tasks/${id}/start`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    refresh();
  }
  async function finishTask(id: string, type: string) {
    const phaseOtp = type === "Pickup" ? pickupOtp : dropOtp;
    await api(`/tasks/${id}/finish`, {
      method: "POST",
      body: JSON.stringify({ routeKm: 6, waitMin: 10, phaseOtp }),
    });
    refresh();
  }
  useEffect(() => {
    refresh();
  }, [driverId]);
  return (
    <div className="row">
      <div className="card" style={{ flex: "1 1 320px" }}>
        <h3>Driver Console</h3>
        <div className="row">
          <select
            className="input"
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
          >
            <option value="driver-1">driver-1</option>
            <option value="driver-2">driver-2</option>
          </select>
          <button className="button" onClick={toggleOnline}>
            {online ? "Go Offline" : "Go Online"}
          </button>
          <button className="button secondary" onClick={refresh}>
            Refresh
          </button>
        </div>
        <div style={{ marginTop: 8 }}>
          <label>Pickup OTP</label>
          <input
            className="input"
            value={pickupOtp}
            onChange={(e) => setPickupOtp(e.target.value)}
          />
          <label>Drop OTP</label>
          <input
            className="input"
            value={dropOtp}
            onChange={(e) => setDropOtp(e.target.value)}
          />
        </div>
      </div>
      <div className="card" style={{ flex: "2 1 540px" }}>
        <h3>Active Tasks</h3>
        {tasks.length === 0 && <small className="muted">No active tasks</small>}
        {tasks.map((t: any) => (
          <div key={t.id} className="card">
            <div>
              <strong>{t.type}</strong> — booking {t.bookingId.slice(0, 8)}
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              {!t.startTs ? (
                <button className="button" onClick={() => startTask(t.id)}>
                  Start
                </button>
              ) : (
                <button
                  className="button"
                  onClick={() => finishTask(t.id, t.type)}
                >
                  Finish
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
