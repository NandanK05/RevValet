
import { api } from "../lib/api";
export default function Admin() {
  async function reseed() {
    await api("/admin/seed", { method: "POST", body: JSON.stringify({}) });
    alert("DB reseeded.");
  }
  return (
    <div className="card">
      <h3>Admin</h3>
      <p>Reset demo data on the server.</p>
      <button className="button" onClick={reseed}>
        Reseed
      </button>
    </div>
  );
}
