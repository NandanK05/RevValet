import { Routes, Route, Link } from "react-router-dom";
import "../index.css";
import Customer from "./Customer";
import Driver from "./Driver";
import Center from "./Center";
import Admin from "./Admin";
import Home from "./Home";

export default function App() {
  return (
    <div>
      <nav className="navbar">
        <div className="container navbar-container">
          <div className="navbar-brand">
            <strong className="brand-text">RevValet</strong>
            <div className="nav-links">
              <Link to="/" className="nav-link">
                Home
              </Link>
              <Link to="/customer" className="nav-link">
                Customer
              </Link>
              <Link to="/driver" className="nav-link">
                Driver
              </Link>
              <Link to="/center" className="nav-link">
                Center
              </Link>
              <Link to="/admin" className="nav-link">
                Admin
              </Link>
            </div>
          </div>
          <span className="badge">MVP</span>
        </div>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/customer" element={<Customer />} />
          <Route path="/driver" element={<Driver />} />
          <Route path="/center" element={<Center />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>
    </div>
  );
}
