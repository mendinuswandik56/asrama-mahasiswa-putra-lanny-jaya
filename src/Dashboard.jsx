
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
  XCircle,
  Plus,
  Search,
  Edit,
  Trash2,
  Save,
  X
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

const emptyResidentForm = {
  full_name: "",
  nim: "",
  room_number: ""
};

export default function Dashboard({ session, profile, onLogout }) {
  const [active, setActive] = useState("overview");
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [roomDrafts, setRoomDrafts] = useState({});
  const [actionLoading, setActionLoading] = useState("");

  // State khusus pengelolaan penghuni.
  const [showResidentForm, setShowResidentForm] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState(null);
  const [residentForm, setResidentForm] = useState(emptyResidentForm);
  const [residentSearch, setResidentSearch] = useState("");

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

  // Membuka form tambah penghuni.
  function openAddResidentForm() {
    setEditingResidentId(null);
    setResidentForm(emptyResidentForm);
    setShowResidentForm(true);
    setErrorMessage("");
    setNotice("");
  }

  // Membuka form edit penghuni.
  function openEditResidentForm(resident) {
    setEditingResidentId(resident.id);
    setResidentForm({
      full_name: resident.full_name || "",
      nim: resident.nim || "",
      room_number: resident.room_number || ""
    });
    setShowResidentForm(true);
    setErrorMessage("");
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // Menutup form penghuni.
  function closeResidentForm() {
    setShowResidentForm(false);
    setEditingResidentId(null);
    setResidentForm(emptyResidentForm);
  }

  // Menyimpan penghuni baru atau perubahan data penghuni.
  async function saveResident(event) {
    event.preventDefault();

    const fullName = residentForm.full_name.trim();
    const nim = residentForm.nim.trim();
    const roomNumber = residentForm.room_number.trim();

    if (!fullName || !nim || !roomNumber) {
      setErrorMessage("Nama, NIM, dan nomor kamar wajib diisi.");
      return;
    }

    setActionLoading("resident-save");
    setErrorMessage("");
    setNotice("");

    try {
      const residentData = {
        full_name: fullName,
        nim: nim,
        room_number: roomNumber
      };

      if (editingResidentId) {
        const { error } = await supabase
          .from("residents")
          .update(residentData)
          .eq("id", editingResidentId);

        if (error) throw error;

        setNotice("Data penghuni berhasil diperbarui.");
      } else {
        const { error } = await supabase
          .from("residents")
          .insert({
            ...residentData,
            status: "aktif"
          });

        if (error) throw error;

        setNotice("Penghuni baru berhasil ditambahkan.");
      }

      closeResidentForm();
      await loadData();

    } catch (error) {
      console.error("Gagal menyimpan penghuni:", error);
      setErrorMessage(
        "Gagal menyimpan data penghuni: " +
        (error.message || "Terjadi kesalahan.")
      );
    } finally {
      setActionLoading("");
    }
  }

  // Menghapus data penghuni.
  async function deleteResident(resident) {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus data ${resident.full_name}? Tindakan ini tidak dapat dibatalkan.`
    );

    if (!confirmed) return;

    setActionLoading(`resident-delete-${resident.id}`);
    setErrorMessage("");
    setNotice("");

    try {
      const { error } = await supabase
        .from("residents")
        .delete()
        .eq("id", resident.id);

      if (error) throw error;

      setNotice(
        `Data penghuni ${resident.full_name} berhasil dihapus.`
      );

      await loadData();

    } catch (error) {
      console.error("Gagal menghapus penghuni:", error);
      setErrorMessage(
        "Gagal menghapus data penghuni: " +
        (error.message || "Terjadi kesalahan.")
      );
    } finally {
      setActionLoading("");
    }
  }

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
      const { data: existingResident, error: checkError } =
        await supabase
          .from("residents")
          .select("registration_id")
          .eq("registration_id", registration.id)
          .limit(1);

      if (checkError) throw checkError;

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

      const { error: updateError } = await supabase
        .from("registrations")
        .update({ status: "diterima" })
        .eq("id", registration.id);

      if (updateError) throw updateError;

      setRoomDrafts((previous) => ({
        ...previous,
        [registration.id]: ""
      }));

      await loadData();

      setNotice(
        `Pendaftaran ${registration.full_name} berhasil diterima dan dimasukkan ke Data Penghuni.`
      );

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

      await loadData();

      setNotice(
        `Pendaftaran ${registration.full_name} berhasil ditolak.`
      );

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

  // Tampilan tabel umum.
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
                    <label>Nomor Kamar</label>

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

  // Tampilan khusus pengelolaan data penghuni.
  function renderResidents() {
    const search = residentSearch.trim().toLowerCase();

    const filteredResidents = data.residents.filter((resident) => {
      const name = (resident.full_name || "").toLowerCase();
      const nim = (resident.nim || "").toLowerCase();
      const room = (resident.room_number || "").toLowerCase();

      return (
        name.includes(search) ||
        nim.includes(search) ||
        room.includes(search)
      );
    });

    return (
      <div className="resident-management">

        <div className="resident-toolbar">
          <div className="resident-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Cari nama, NIM, atau kamar..."
              value={residentSearch}
              onChange={(e) => setResidentSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="resident-add-button"
            onClick={openAddResidentForm}
          >
            <Plus size={17} />
            Tambah Penghuni
          </button>
        </div>

        {showResidentForm && (
          <form
            className="resident-form"
            onSubmit={saveResident}
          >
            <div className="resident-form-heading">
              <h3>
                {editingResidentId
                  ? "Edit Data Penghuni"
                  : "Tambah Penghuni Baru"}
              </h3>

              <button
                type="button"
                className="resident-close-button"
                onClick={closeResidentForm}
                aria-label="Tutup form"
              >
                <X size={19} />
              </button>
            </div>

            <div className="resident-form-grid">
              <div>
                <label>Nama Lengkap</label>
                <input
                  type="text"
                  placeholder="Masukkan nama lengkap"
                  value={residentForm.full_name}
                  onChange={(e) =>
                    setResidentForm((previous) => ({
                      ...previous,
                      full_name: e.target.value
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label>Nomor Induk Mahasiswa (NIM)</label>
                <input
                  type="text"
                  placeholder="Masukkan NIM"
                  value={residentForm.nim}
                  onChange={(e) =>
                    setResidentForm((previous) => ({
                      ...previous,
                      nim: e.target.value
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label>Nomor Kamar</label>
                <input
                  type="text"
                  placeholder="Contoh: A-01"
                  value={residentForm.room_number}
                  onChange={(e) =>
                    setResidentForm((previous) => ({
                      ...previous,
                      room_number: e.target.value
                    }))
                  }
                  required
                />
              </div>
            </div>

            <div className="resident-form-actions">
              <button
                type="button"
                className="resident-cancel-button"
                onClick={closeResidentForm}
                disabled={actionLoading === "resident-save"}
              >
                Batal
              </button>

              <button
                type="submit"
                className="resident-save-button"
                disabled={actionLoading === "resident-save"}
              >
                <Save size={16} />
                {actionLoading === "resident-save"
                  ? "Menyimpan..."
                  : editingResidentId
                    ? "Simpan Perubahan"
                    : "Simpan Penghuni"}
              </button>
            </div>
          </form>
        )}

        <div className="resident-list-heading">
          <div>
            <h3>Daftar Penghuni</h3>
            <p>
              Menampilkan {filteredResidents.length} dari{" "}
              {data.residents.length} penghuni.
            </p>
          </div>
        </div>

        {filteredResidents.length === 0 ? (
          <p className="dashboard-empty">
            {data.residents.length === 0
              ? "Belum ada data penghuni asrama."
              : "Penghuni yang dicari tidak ditemukan."}
          </p>
        ) : (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table resident-table">
              <thead>
                <tr>
                  <th>Nama Lengkap</th>
                  <th>NIM</th>
                  <th>Nomor Kamar</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredResidents.map((resident) => (
                  <tr key={resident.id}>
                    <td>{resident.full_name || "-"}</td>
                    <td>{resident.nim || "-"}</td>
                    <td>{resident.room_number || "-"}</td>
                    <td>
                      <span className="resident-status">
                        {resident.status || "aktif"}
                      </span>
                    </td>
                    <td>
                      <div className="resident-row-actions">
                        <button
                          type="button"
                          className="resident-edit-button"
                          onClick={() =>
                            openEditResidentForm(resident)
                          }
                          title="Edit penghuni"
                          disabled={Boolean(actionLoading)}
                        >
                          <Edit size={16} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="resident-delete-button"
                          onClick={() => deleteResident(resident)}
                          title="Hapus penghuni"
                          disabled={Boolean(actionLoading)}
                        >
                          <Trash2 size={16} />
                          {actionLoading ===
                          `resident-delete-${resident.id}`
                            ? "Menghapus..."
                            : "Hapus"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  const sections = {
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
                    : sections[active]?.title ||
                      "Data Penghuni Asrama"}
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
              : active === "residents"
                ? renderResidents()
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
