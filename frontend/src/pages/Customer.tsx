import { useEffect, useState } from "react";
import { api } from "../lib/api";
export default function Customer() {
  const [user, setUser] = useState<any>(null);
  const [centers, setCenters] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedCenter, setSelectedCenter] = useState<string>("");
  const [date, setDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [hour, setHour] = useState<number>(10);
  const [vehicleId, setVehicleId] = useState<string>("");
  const [bookings, setBookings] = useState<any[]>([]);
  const [pickupAddress, setPickupAddress] = useState<string>("Home, Madhapur");
  const [pickupLat, setPickupLat] = useState<string>("17.435");
  const [pickupLng, setPickupLng] = useState<string>("78.395");
  const [slots, setSlots] = useState<any[]>([]);

  async function loginDev() {
    await api("/auth/otp/start", {
      method: "POST",
      body: JSON.stringify({ phone: "+911234567890", role: "customer" }),
    });
    const resp = await api("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({
        phone: "+911234567890",
        role: "customer",
        otp: "1234",
      }),
    });
    setUser(resp.user);
  }
  useEffect(() => {
    (async () => {
      const c = await api("/centers");
      setCenters(c.centers);
    })();
  }, []);
  useEffect(() => {
    if (!user) return;
    (async () => {
      setVehicles((await api(`/vehicles?userId=${user.id}`)).vehicles);
      setBookings((await api(`/bookings?userId=${user.id}`)).bookings);
    })();
  }, [user]);
  async function loadSlots() {
    if (!selectedCenter) return;
    setSlots(
      (await api(`/centers/${selectedCenter}/slots?date=${date}`)).slots
    );
  }
  async function addVehicle() {
    if (!user) return;
    const v = await api("/vehicles", {
      method: "POST",
      body: JSON.stringify({
        userId: user.id,
        type: "car",
        make: "Maruti",
        model: "Baleno",
        regNo: "TS09 XY 9876",
        fuel: "Petrol",
        transmission: "Manual",
      }),
    });
    setVehicles([...vehicles, v.vehicle]);
  }
  async function book() {
    if (!user || !vehicleId || !selectedCenter)
      return alert("Pick vehicle and center");
    const pickupTimeISO = `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;
    const resp = await api("/bookings", {
      method: "POST",
      body: JSON.stringify({
        userId: user.id,
        vehicleId,
        centerId: selectedCenter,
        pickupTimeISO,
        pickupAddress,
        pickupLat,
        pickupLng,
      }),
    });
    alert("Booking created. Pickup OTP: " + resp.booking.pickupOtp);
    setBookings((await api(`/bookings?userId=${user.id}`)).bookings);
  }
  return (
    <div className="row">
      <div className="card" style={{ flex: "1 1 360px" }}>
        <h3>Customer Login (dev)</h3>
        {user ? (
          <div>
            Logged in as <strong>{user.name}</strong>
          </div>
        ) : (
          <button className="button" onClick={loginDev}>
            Login as Demo Customer
          </button>
        )}
      </div>
      <div className="card" style={{ flex: "2 1 520px" }}>
        <h3>Create Booking</h3>
        <div className="row">
          <div style={{ flex: "1 1 240px" }}>
            <label>Center</label>
            <select
              className="input"
              value={selectedCenter}
              onChange={(e) => setSelectedCenter(e.target.value)}
            >
              <option value="">Select center</option>
              {centers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Date</label>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label>Hour</label>
            <select
              className="input"
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            >
              {Array.from({ length: 10 }, (_, i) => i + 9).map((h) => (
                <option key={h} value={h}>
                  {h}:00
                </option>
              ))}
            </select>
          </div>
          <div style={{ alignSelf: "end" }}>
            <button className="button secondary" onClick={loadSlots}>
              Check Slots
            </button>
          </div>
        </div>
        {slots.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <table>
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Capacity</th>
                  <th>Reserved</th>
                  <th>Available</th>
                </tr>
              </thead>
              <tbody>
                {slots.map((s: any) => (
                  <tr key={s.hour}>
                    <td>{s.hour}:00</td>
                    <td>{s.capacity}</td>
                    <td>{s.reserved}</td>
                    <td>{s.available}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="row" style={{ marginTop: 8 }}>
          <div style={{ flex: "1 1 220px" }}>
            <label>Vehicle</label>
            <select
              className="input"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
            >
              <option value="">Select vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} ({v.regNo})
                </option>
              ))}
            </select>
            <button
              className="button"
              style={{ marginTop: 8 }}
              onClick={addVehicle}
            >
              + Quick Add Vehicle
            </button>
          </div>
          <div style={{ flex: "2 1 320px" }}>
            <label>Pickup Address</label>
            <input
              className="input"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
            />
            <div className="row">
              <input
                className="input"
                value={pickupLat}
                onChange={(e) => setPickupLat(e.target.value)}
                placeholder="Lat"
              />
              <input
                className="input"
                value={pickupLng}
                onChange={(e) => setPickupLng(e.target.value)}
                placeholder="Lng"
              />
            </div>
          </div>
        </div>
        <button className="button" style={{ marginTop: 10 }} onClick={book}>
          Book Pickup
        </button>
      </div>
      <div className="card" style={{ flex: "1 1 360px" }}>
        <h3>My Bookings</h3>
        {bookings.map((b) => (
          <div key={b.id} className="card">
            <div>
              <strong>{b.status}</strong>
            </div>
            <div>
              <small className="muted">
                {new Date(b.pickupTimeISO).toLocaleString()}
              </small>
            </div>
            <div>
              Pickup OTP: <strong>{b.pickupOtp}</strong>
            </div>
            <div>
              Drop OTP: <strong>{b.dropOtp}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
