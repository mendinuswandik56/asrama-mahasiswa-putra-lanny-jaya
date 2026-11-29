
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Megaphone,
  CalendarDays,
  MessageSquare,
  LogOut,
  Home,
  RefreshCw,
  CheckCircle,
  XCircle
} from "lucide-react";

const menus = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "registrations", label: "Pendaftaran", icon: ClipboardList },
  { id: "residents", label: "Data Penghuni", icon: Users },
  { id: "announcements", label: "Pengumuman", icon: Megaphone },
  { id: "activities", label: "Kegiatan", icon: CalendarDays },
  { id: "complaints", label: "Pengaduan", icon: MessageSquare }
];

const tableNames = [
  "registrations",
  "residents",
  "announcements",
  "activities",
  "complaints"
];

const emptyData = {
  registrations: [],
  residents: [],
  announcements: [],
  activities: [],
  complaints: []
};

export default function Dashboard({ session, profile, onLogout }) {
  const [active, setActive] = useState("overview");
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [roomDrafts, setRoomDrafts] = useState({});
  const [actionLoading, setActionLoading] = useState("");

  async function loadData() {
    setLoading(true);
    setErrorMessage("");

    try {
      const results = await Promise.all(
        tableNames.map((table) =>
          supabase.from(table).select("*")
        )
      );

      const nextData = { ...emptyData };
      const errors = [];

      results.forEach((result, index) => {
        const table = tableNames[index];

        if (result.error) {
          errors.push(table);
          console.error(
            `Gagal mengambil data ${table}:`,
            result.error
          );
        } else {
          nextData[table] = result.data || [];
        }
      });

      setData(nextData);

      if (errors.length > 0) {
        setErrorMessage(
          "Sebagian data tidak dapat dimuat: " +
          errors.join(", ") +
          ". Periksa izin akses Supabase."
        );
      }
    } catch (error) {
      console.error("Kesalahan Dashboard:", error);
      setErrorMessage(
        "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Menyetujui pendaftaran dan memasukkan mahasiswa
  // ke dalam tabel residents.
  async function approveRegistration(registration) {
    const roomNumber = roomDrafts[registration.id]?.trim();

    if (!roomNumber) {
      setErrorMessage(
        "Masukkan nomor kamar sebelum menyetujui pendaftaran."
      );
      return;
    }

    const confirmed = window.confirm(
      `Setujui pendaftaran ${registration.full_name} dan tempatkan di kamar ${roomNumber}?`
    );

    if (!confirmed) return;

    setActionLoading(registration.id);
    setErrorMessage("");
    setNotice("");

    try {
      // Periksa apakah mahasiswa sudah masuk Data Penghuni.
      const { data: existingResident, error: checkError } =
        await supabase
          .from("residents")
          .select("registration_id")
          .eq("registration_id", registration.id)
          .limit(1);

      if (checkError) throw checkError;

      // Jika belum ada, masukkan ke Data Penghuni.
      if (!existingResident || existingResident.length === 0) {
        const { error: insertError } = await supabase
          .from("residents")
          .insert({
            registration_id: registration.id,
            full_name: registration.full_name,
            nim: registration.nim,
            room_number: roomNumber,
            status: "aktif"
          });

        if (insertError) throw insertError;
      }

      // Perbarui status pendaftaran.
      const { error: updateError } = await supabase
        .from("registrations")
        .update({ status: "diterima" })
        .eq("id", registration.id);

      if (updateError) throw updateError;

      setNotice(
        `Pendaftaran ${registration.full_name} berhasil diterima dan dimasukkan ke Data Penghuni.`
      );

      setRoomDrafts((previous) => ({
        ...previous,
        [registration.id]: ""
      }));

      await loadData();

    } catch (error) {
      console.error("Gagal menyetujui pendaftaran:", error);
      setErrorMessage(
        "Gagal menyetujui pendaftaran: " +
        (error.message || "Terjadi kesalahan.")
      );
    } finally {
      setActionLoading("");
    }
  }

  // Menolak pendaftaran mahasiswa.
  async function rejectRegistration(registration) {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menolak pendaftaran ${registration.full_name}?`
    );

    if (!confirmed) return;

    setActionLoading(registration.id);
    setErrorMessage("");
    setNotice("");

    try {
      const { error } = await supabase
        .from("registrations")
        .update({ status: "ditolak" })
        .eq("id", registration.id);

      if (error) throw error;

      setNotice(
        `Pendaftaran ${registration.full_name} berhasil ditolak.`
      );

      await loadData();

    } catch (error) {
      console.error("Gagal menolak pendaftaran:", error);
      setErrorMessage(
        "Gagal menolak pendaftaran: " +
        (error.message || "Terjadi kesalahan.")
      );
    } finally {
      setActionLoading("");
    }
  }

  function renderTable(rows, columns) {
    if (!rows.length) {
      return (
        <p className="dashboard-empty">
          Belum ada data.
        </p>
      );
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

  // Tampilan khusus menu pendaftaran.
  function renderRegistrations() {
    const rows = data.registrations;

    if (!rows.length) {
      return (
        <p className="dashboard-empty">
          Belum ada mahasiswa yang mendaftar.
        </p>
      );
    }

    return (
      <div className="dashboard-registration-list">
        {rows.map((registration) => {
          const status = (
            registration.status || "menunggu"
          ).toLowerCase();

          const isWaiting = status === "menunggu";
          const isBusy = actionLoading === registration.id;

          return (
            <article
              className="registration-card"
              key={registration.id}
            >
              <div className="registration-card-header">
                <div>
                  <h3>{registration.full_name}</h3>
                  <p>NIM: {registration.nim || "-"}</p>
                </div>

                <span
                  className={`registration-status ${status}`}
                >
                  {status.toUpperCase()}
                </span>
              </div>

              <div className="registration-details">
                <div>
                  <small>Nomor Telepon</small>
                  <strong>{registration.phone || "-"}</strong>
                </div>

                <div>
                  <small>Fakultas</small>
                  <strong>{registration.faculty || "-"}</strong>
                </div>

                <div>
                  <small>Asal Daerah</small>
                  <strong>{registration.origin || "-"}</strong>
                </div>

                <div>
                  <small>Alasan Mendaftar</small>
                  <strong>{registration.reason || "-"}</strong>
                </div>
              </div>

              {isWaiting && (
                <div className="registration-actions">
                  <div className="registration-room-input">
                    <label>
                      Nomor Kamar
                    </label>

                    <input
                      type="text"
                      placeholder="Contoh: A-01"
                      value={roomDrafts[registration.id] || ""}
                      onChange={(e) =>
                        setRoomDrafts((previous) => ({
                          ...previous,
                          [registration.id]: e.target.value
                        }))
                      }
                      disabled={isBusy}
                    />
                  </div>

                  <div className="registration-buttons">
                    <button
                      type="button"
                      className="registration-approve"
                      onClick={() =>
                        approveRegistration(registration)
                      }
                      disabled={isBusy}
                    >
                      <CheckCircle size={16} />
                      {isBusy ? "Memproses..." : "Terima"}
                    </button>

                    <button
                      type="button"
                      className="registration-reject"
                      onClick={() =>
                        rejectRegistration(registration)
                      }
                      disabled={isBusy}
                    >
                      <XCircle size={16} />
                      Tolak
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  const sections = {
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

        <p className="dashboard-menu-title">
          MENU UTAMA
        </p>

        {menus.map((menu) => {
          const Icon = menu.icon;

          return (
            <button
              key={menu.id}
              type="button"
              className={`dashboard-menu ${
                active === menu.id ? "active" : ""
              }`}
              onClick={() => setActive(menu.id)}
            >
              <Icon size={18} />
              {menu.label}
            </button>
          );
        })}

        <button
          type="button"
          className="dashboard-logout"
          onClick={onLogout}
        >
          <LogOut size={18} />
          Keluar
        </button>
      </aside>

      <main className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <span className="dashboard-eyebrow">
              ASRAMA MAHASISWA PUTRA LANNY JAYA
            </span>
            <h1>Dashboard Pengurus</h1>
          </div>

          <div className="dashboard-user">
            <strong>
              {profile?.full_name ||
                session?.user?.email ||
                "Pengurus"}
            </strong>
            <small>{profile?.role || "Pengurus"}</small>
          </div>
        </header>

        {active === "overview" ? (
          <>
            <div className="dashboard-welcome">
              <div>
                <h2>
                  Selamat datang,{" "}
                  {profile?.full_name || "Pengurus"}!
                </h2>
                <p>
                  Kelola informasi dan administrasi asrama melalui panel ini.
                </p>
              </div>

              <button
                type="button"
                onClick={loadData}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Perbarui Data
              </button>
            </div>

            <div className="dashboard-stats">
              {menus.slice(1).map((menu) => {
                const Icon = menu.icon;

                return (
                  <button
                    type="button"
                    key={menu.id}
                    className="dashboard-stat"
                    onClick={() => setActive(menu.id)}
                  >
                    <Icon size={22} />
                    <strong>
                      {data[menu.id]?.length || 0}
                    </strong>
                    <span>{menu.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <section className="dashboard-content">
            <div className="dashboard-content-heading">
              <div>
                <span className="dashboard-eyebrow">
                  MANAJEMEN ASRAMA
                </span>

                <h2>
                  {active === "registrations"
                    ? "Pendaftaran Mahasiswa"
                    : sections[active]?.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={loadData}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Muat ulang
              </button>
            </div>

            {active === "registrations"
              ? renderRegistrations()
              : sections[active] &&
                renderTable(
                  sections[active].rows,
                  sections[active].columns
                )}
          </section>
        )}

        {loading && (
          <p className="dashboard-message">
            Memuat data...
          </p>
        )}

        {errorMessage && (
          <p className="dashboard-message dashboard-error">
            {errorMessage}
          </p>
        )}

        {notice && (
          <p className="dashboard-message dashboard-success">
            {notice}
          </p>
        )}

        <footer className="dashboard-footer">
          <Home size={15} />
          AMPLJ © 2026 - Dashboard Pengurus
        </footer>

      </main>
    </div>
  );
}
