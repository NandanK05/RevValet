import express from "express";
import cors from "cors";
import { v4 as uuid } from "uuid";

const app = express();
app.use(cors());
app.use(express.json());

// ---------------- In-memory "DB" ----------------
const db = {
  users: [], // {id, role:'customer'|'driver'|'center', phone|email, name, rating}
  drivers: [], // {id, userId, online, currentTaskId, location:{lat,lng}, dlNo, vehicleTypes}
  centers: [], // {id, name, type, email, phone, address, lat, lng, capacityPerHour, services:[], rating}
  vehicles: [], // {id, userId, type, make, model, regNo, fuel, transmission}
  bookings: [], // {id, userId, vehicleId, centerId, pickupTimeISO, status, priceBreakup, pickupOtp, dropOtp, taskPickupId, taskDropId, pickupAddress, pickupLat, pickupLng}
  tasks: [], // {id, bookingId, type:'Pickup'|'Drop', driverId, startTs, endTs, routeKm, waitMin, odometerStart, odometerEnd, fuelBefore, fuelAfter}
  inspections: [], // {id, bookingId, phase:'Pre'|'Post', photos:[], notes, odometer, fuelLevel}
};

// Seed data
function seed() {
  db.users.length = 0;
  db.drivers.length = 0;
  db.centers.length = 0;
  db.vehicles.length = 0;
  db.bookings.length = 0;
  db.tasks.length = 0;
  db.inspections.length = 0;

  const center1 = {
    id: "center-1",
    name: "Metro Motors Service",
    type: "FNG",
    email: "center-1@example.com",
    phone: "+911111111111",
    address: "Jubilee Hills, Hyderabad",
    lat: 17.43,
    lng: 78.41,
    capacityPerHour: 6,
    services: ["Periodic", "AC", "Brakes", "Tyres"],
    rating: 4.6,
  };
  const center2 = {
    id: "center-2",
    name: "Prime Auto Care",
    type: "OEM",
    email: "center-2@example.com",
    phone: "+911222222222",
    address: "Gachibowli, Hyderabad",
    lat: 17.44,
    lng: 78.35,
    capacityPerHour: 4,
    services: ["Periodic", "Engine", "EV"],
    rating: 4.3,
  };
  db.centers.push(center1, center2);

  const cust = {
    id: "user-1",
    role: "customer",
    phone: "+911234567890",
    name: "Demo Customer",
    rating: 4.9,
  };
  const driverUser = {
    id: "user-2",
    role: "driver",
    phone: "+919999999001",
    name: "Dev Driver 1",
    rating: 4.8,
  };
  const driverUser2 = {
    id: "user-3",
    role: "driver",
    phone: "+919999999002",
    name: "Dev Driver 2",
    rating: 4.7,
  };
  const centerUser = {
    id: "user-4",
    role: "center",
    email: "center-1@example.com",
    name: "Center Operator",
    rating: 4.6,
  };
  db.users.push(cust, driverUser, driverUser2, centerUser);

  const d1 = {
    id: "driver-1",
    userId: "user-2",
    online: true,
    currentTaskId: null,
    location: { lat: 17.435, lng: 78.4 },
    dlNo: "TS09-2026-1234567",
    vehicleTypes: ["car", "bike"],
  };
  const d2 = {
    id: "driver-2",
    userId: "user-3",
    online: true,
    currentTaskId: null,
    location: { lat: 17.438, lng: 78.36 },
    dlNo: "TS09-2027-7654321",
    vehicleTypes: ["car"],
  };
  db.drivers.push(d1, d2);

  const v1 = {
    id: "veh-1",
    userId: "user-1",
    type: "car",
    make: "Hyundai",
    model: "i20",
    regNo: "TS09 AB 1234",
    fuel: "Petrol",
    transmission: "Manual",
  };
  db.vehicles.push(v1);
}
seed();

// Utils
const distanceKm = (a, b) => {
  const R = 6371,
    dLat = ((b.lat - a.lat) * Math.PI) / 180,
    dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180,
    la2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * R;
};
const nowISO = () => new Date().toISOString();
const genOtp = () => "1234"; // dev

// ---------------- Auth (dev OTP) ----------------
app.post("/auth/otp/start", (req, res) => {
  const { phone, role, email } = req.body || {};
  let user;
  if (role === "center" && email)
    user = db.users.find((u) => u.role === "center" && u.email === email);
  else if (phone)
    user = db.users.find(
      (u) => u.phone === phone && (role ? u.role === role : true)
    );
  if (!user) {
    if (role === "customer" && phone) {
      user = {
        id: uuid(),
        role: "customer",
        phone,
        name: "New Customer",
        rating: 5.0,
      };
      db.users.push(user);
    } else
      return res
        .status(404)
        .json({ ok: false, error: "User not found for provided details" });
  }
  res.json({ ok: true, otpSent: true });
});

app.post("/auth/otp/verify", (req, res) => {
  const { phone, email, otp, role } = req.body || {};
  if (otp !== "1234")
    return res.status(401).json({ ok: false, error: "Invalid OTP" });
  let user;
  if (role === "center" && email)
    user = db.users.find((u) => u.role === "center" && u.email === email);
  else if (phone)
    user = db.users.find(
      (u) => u.phone === phone && (role ? u.role === role : true)
    );
  if (!user)
    return res.status(404).json({ ok: false, error: "User not found" });
  const token = Buffer.from(
    JSON.stringify({ uid: user.id, role: user.role })
  ).toString("base64");
  res.json({ ok: true, token, user });
});

// ---------------- Centers & Slots ----------------
app.get("/centers", (_, res) => res.json({ ok: true, centers: db.centers }));

app.get("/centers/:id/slots", (req, res) => {
  const center = db.centers.find((c) => c.id === req.params.id);
  if (!center)
    return res.status(404).json({ ok: false, error: "Center not found" });
  const { date } = req.query; // YYYY-MM-DD
  const hours = Array.from({ length: 10 }, (_, i) => i + 9);
  const out = hours.map((h) => {
    const reserved = db.bookings.filter(
      (b) =>
        b.centerId === center.id &&
        b.pickupTimeISO?.startsWith(date) &&
        new Date(b.pickupTimeISO).getHours() === h
    ).length;
    return {
      hour: h,
      capacity: center.capacityPerHour,
      reserved,
      available: Math.max(0, center.capacityPerHour - reserved),
    };
  });
  res.json({ ok: true, slots: out });
});

// ---------------- Vehicles ----------------
app.get("/vehicles", (req, res) => {
  const { userId } = req.query;
  res.json({
    ok: true,
    vehicles: db.vehicles.filter((v) => !userId || v.userId === userId),
  });
});

app.post("/vehicles", (req, res) => {
  const { userId, type, make, model, regNo, fuel, transmission } =
    req.body || {};
  if (!userId || !type || !make || !model || !regNo)
    return res.status(400).json({ ok: false, error: "Missing fields" });
  const v = {
    id: uuid(),
    userId,
    type,
    make,
    model,
    regNo,
    fuel: fuel || "",
    transmission: transmission || "",
  };
  db.vehicles.push(v);
  res.json({ ok: true, vehicle: v });
});

// ---------------- Booking & Matching ----------------
function findNearestDriver(lat, lng, vehicleType = "car") {
  const base = { lat, lng };
  const on = db.drivers.filter(
    (d) => d.online && !d.currentTaskId && d.vehicleTypes.includes(vehicleType)
  );
  if (!on.length) return null;
  on.sort(
    (a, b) => distanceKm(a.location, base) - distanceKm(b.location, base)
  );
  return on[0];
}

app.post("/bookings", (req, res) => {
  const {
    userId,
    vehicleId,
    centerId,
    pickupTimeISO,
    pickupAddress,
    pickupLat,
    pickupLng,
  } = req.body || {};
  const center = db.centers.find((c) => c.id === centerId);
  const vehicle = db.vehicles.find((v) => v.id === vehicleId);
  if (!userId || !vehicle || !center || !pickupTimeISO)
    return res.status(400).json({ ok: false, error: "Missing/invalid fields" });

  const booking = {
    id: uuid(),
    userId,
    vehicleId,
    centerId,
    pickupTimeISO,
    pickupAddress: pickupAddress || "Customer Address",
    pickupLat: Number(pickupLat) || 17.435,
    pickupLng: Number(pickupLng) || 78.395,
    status: "Scheduled",
    priceBreakup: { driverFee: 299, perKm: 15, waitPerMin: 2, estTotal: 499 },
    pickupOtp: genOtp(),
    dropOtp: genOtp(),
    taskPickupId: null,
    taskDropId: null,
    createdAt: nowISO(),
  };
  db.bookings.push(booking);

  const driver = findNearestDriver(
    booking.pickupLat,
    booking.pickupLng,
    vehicle.type
  );
  if (driver) {
    const task = {
      id: uuid(),
      bookingId: booking.id,
      type: "Pickup",
      driverId: driver.id,
      startTs: null,
      endTs: null,
      routeKm: 0,
      waitMin: 0,
      odometerStart: null,
      odometerEnd: null,
      fuelBefore: null,
      fuelAfter: null,
    };
    db.tasks.push(task);
    booking.taskPickupId = task.id;
    driver.currentTaskId = task.id;
  }
  res.json({ ok: true, booking });
});

app.get("/bookings", (req, res) => {
  const { userId, centerId } = req.query;
  let out = db.bookings;
  if (userId) out = out.filter((b) => b.userId === userId);
  if (centerId) out = out.filter((b) => b.centerId === centerId);
  res.json({ ok: true, bookings: out });
});

app.get("/bookings/:id", (req, res) => {
  const b = db.bookings.find((x) => x.id === req.params.id);
  if (!b) return res.status(404).json({ ok: false, error: "Not found" });
  const pickupTask = db.tasks.find((t) => t.id === b.taskPickupId);
  const dropTask = db.tasks.find((t) => t.id === b.taskDropId);
  res.json({ ok: true, booking: b, pickupTask, dropTask });
});

// Driver tasks
app.get("/driver/:driverId/tasks", (req, res) => {
  const tasks = db.tasks.filter(
    (t) => t.driverId === req.params.driverId && !t.endTs
  );
  res.json({ ok: true, tasks });
});

app.post("/tasks/:taskId/start", (req, res) => {
  const task = db.tasks.find((t) => t.id === req.params.taskId);
  if (!task)
    return res.status(404).json({ ok: false, error: "Task not found" });
  if (!task.startTs) task.startTs = nowISO();
  res.json({ ok: true, task });
});

app.post("/tasks/:taskId/finish", (req, res) => {
  const {
    routeKm = 0,
    waitMin = 0,
    odometerStart = null,
    odometerEnd = null,
    fuelBefore = null,
    fuelAfter = null,
    phaseOtp = null,
  } = req.body || {};
  const task = db.tasks.find((t) => t.id === req.params.taskId);
  if (!task)
    return res.status(404).json({ ok: false, error: "Task not found" });
  const booking = db.bookings.find((b) => b.id === task.bookingId);
  if (!booking)
    return res.status(404).json({ ok: false, error: "Booking not found" });

  if (task.type === "Pickup" && phaseOtp && phaseOtp !== booking.pickupOtp)
    return res.status(403).json({ ok: false, error: "Invalid pickup OTP" });
  if (task.type === "Drop" && phaseOtp && phaseOtp !== booking.dropOtp)
    return res.status(403).json({ ok: false, error: "Invalid drop OTP" });

  task.endTs = nowISO();
  task.routeKm = Number(routeKm) || 0;
  task.waitMin = Number(waitMin) || 0;
  task.odometerStart = odometerStart;
  task.odometerEnd = odometerEnd;
  task.fuelBefore = fuelBefore;
  task.fuelAfter = fuelAfter;

  if (task.type === "Pickup") {
    booking.status = "AtCenter";
    const driver = db.drivers.find((d) => d.id === task.driverId);
    if (driver) driver.currentTaskId = null;
  } else if (task.type === "Drop") {
    booking.status = "Completed";
    const driver = db.drivers.find((d) => d.id === task.driverId);
    if (driver) driver.currentTaskId = null;
  }
  res.json({ ok: true, task, booking });
});

// Center sets status; on Ready -> create Drop task
app.post("/centers/:centerId/bookings/:bookingId/status", (req, res) => {
  const { status } = req.body || {};
  const booking = db.bookings.find(
    (b) => b.id === req.params.bookingId && b.centerId === req.params.centerId
  );
  if (!booking) return res.status(404).json({ ok: false, error: "Not found" });

  booking.status = status || booking.status;
  if (status === "Ready" && !booking.taskDropId) {
    const center = db.centers.find((c) => c.id === booking.centerId);
    const driver = findNearestDriver(center.lat, center.lng, "car");
    if (driver) {
      const task = {
        id: uuid(),
        bookingId: booking.id,
        type: "Drop",
        driverId: driver.id,
        startTs: null,
        endTs: null,
        routeKm: 0,
        waitMin: 0,
        odometerStart: null,
        odometerEnd: null,
        fuelBefore: null,
        fuelAfter: null,
      };
      db.tasks.push(task);
      booking.taskDropId = task.id;
      driver.currentTaskId = task.id;
    }
  }
  res.json({ ok: true, booking });
});

// Drivers: toggle online
app.post("/drivers/:driverId/online", (req, res) => {
  const d = db.drivers.find((x) => x.id === req.params.driverId);
  if (!d) return res.status(404).json({ ok: false, error: "Driver not found" });
  d.online = Boolean(req.body?.online);
  res.json({ ok: true, driver: d });
});

// Admin: reseed
app.post("/admin/seed", (_, res) => {
  seed();
  res.json({ ok: true });
});

app.get("/", (_, res) =>
  res.json({
    ok: true,
    service: "revvalet-server",
    time: new Date().toISOString(),
  })
);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log("revvalet-server listening on", PORT));
