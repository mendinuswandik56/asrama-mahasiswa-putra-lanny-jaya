
import { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import {
  LayoutDashboard, Users, ClipboardList,
  Megaphone, CalendarDays, MessageSquare,
  LogOut, Home, RefreshCw
} from "lucide-react";

const menus = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "registrations", label: "Pendaftaran", icon: ClipboardList },
  { id: "residents", label: "Data Penghuni", icon: Users },
  { id: "announcements", label: "Pengumuman", icon: Megaphone },
  { id: "activities", label: "Kegiatan", icon: CalendarDays },
  { id: "complaints", label: "Pengaduan", icon: MessageSquare }
];

export default function Dashboard({ session, profile, onLogout }) {
  const [active, setActive] = useState("overview");
  const [data, setData] = useState({
    registrations: [],
    residents: [],
    announcements: [],
    activities: [],
    complaints: []
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setMessage("");

    const tables = [
      "registrations",
      "residents",
      "announcements",
      "activities",
      "complaints"
    ];

    const results = await Promise.all(
      tables.map((table) => supabase.from(table).select("*"))
    );

    const next = {};
    results.forEach((result, index) => {
      if (result.error) {
        next[tables[index]] = [];
      } else {
        next[tables[index]] = result.data || [];
      }
    });

    setData(next);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const currentMenu = menus.find((item) => item.id === active);

  function renderTable(rows, columns) {
    if (!rows.length) {
      return <p className="dashboard-empty">Belum ada data.</p>;
    }

    return (
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id || index}>
                {columns.map((column) => (
                  <td key={column.key}>
                    {row[column.key] == null
                      ? "-"
                      : String(row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const sections = {
    registrations: {
      title: "Pendaftaran Mahasiswa",
      rows: data.registrations,
      columns: [
        { key: "full_name", label: "Nama" },
        { key: "nim", label: "NIM" },
        { key: "phone", label: "Telepon" },
        { key: "faculty", label: "Fakultas" },
        { key: "status", label: "Status" }
      ]
    },
    residents: {
      title: "Data Penghuni Asrama",
      rows: data.residents,
      columns: [
        { key: "full_name", label: "Nama" },
        { key: "nim", label: "NIM" },
        { key: "room_number", label: "Nomor Kamar" },
        { key: "status", label: "Status" }
      ]
    },
    announcements: {
      title: "Pengumuman",
      rows: data.announcements,
      columns: [
        { key: "title", label: "Judul" },
        { key: "is_published", label: "Dipublikasikan" },
        { key: "created_at", label: "Tanggal" }
      ]
    },
    activities: {
      title: "Kegiatan Asrama",
      rows: data.activities,
      columns: [
        { key: "title", label: "Kegiatan" },
        { key: "event_date", label: "Tanggal" },
        { key: "location", label: "Lokasi" }
      ]
    },
    complaints: {
      title: "Pengaduan Mahasiswa",
      rows: data.complaints,
      columns: [
        { key: "full_name", label: "Nama" },
        { key: "title", label: "Judul" },
        { key: "message", label: "Pesan" },
        { key: "status", label: "Status" }
      ]
    }
  };

  return (
    <div className="dashboard-page">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <img src="/logo-amplj.png" alt="Logo AMPLJ" />
          <div>
            <strong>AMPLJ</strong>
            <small>ADMIN PANEL</small>
          </div>
        </div>

        <p className="dashboard-menu-title">MENU UTAMA</p>

        {menus.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`dashboard-menu ${active === id ? "active" : ""}`}
            onClick={() => setActive(id)}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}

        <button className="dashboard-logout" onClick={onLogout}>
          <LogOut size={18} /> Keluar
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="dashboard-eyebrow">ASRAMA MAHASISWA PUTRA LANNY JAYA</span>
            <h1>Dashboard Pengurus</h1>
          </div>
          <div className="dashboard-user">
            <strong>{profile?.full_name || session?.user?.email}</strong>
            <small>{profile?.role || "Pengurus"}</small>
          </div>
        </header>

        {active === "overview" ? (
          <>
            <div className="dashboard-welcome">
              <div>
                <h2>Selamat datang, {profile?.full_name || "Pengurus"}!</h2>
                <p>Kelola informasi dan administrasi asrama melalui panel ini.</p>
              </div>
              <button onClick={loadData} disabled={loading}>
                <RefreshCw size={16} /> Perbarui Data
              </button>
            </div>

            <div className="dashboard-stats">
              {menus.slice(1).map((menu) => (
                <button
                  key={menu.id}
                  className="dashboard-stat"
                  onClick={() => setActive(menu.id)}
                >
                  <menu.icon size={22} />
                  <strong>{data[menu.id]?.length || 0}</strong>
                  <span>{menu.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <section className="dashboard-content">
            <div className="dashboard-content-heading">
              <div>
                <span className="dashboard-eyebrow">MANAJEMEN ASRAMA</span>
                <h2>{sections[active]?.title}</h2>
              </div>
              <button onClick={loadData} disabled={loading}>
                <RefreshCw size={16} /> Muat ulang
              </button>
            </div>
            {sections[active] && renderTable(
              sections[active].rows,
              sections[active].columns
            )}
          </section>
        )}

        {loading && <p className="dashboard-message">Memuat data...</p>}
        {message && <p>{message}</p>}

        <footer className="dashboard-footer">
          <Home size={15} /> AMPLJ © 2026 - Dashboard Pengurus
        </footer>
      </main>
    </div>
  );
}
