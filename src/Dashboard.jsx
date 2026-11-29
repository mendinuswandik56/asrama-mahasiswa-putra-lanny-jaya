
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import {
  LayoutDashboard, Users, ClipboardList, Megaphone,
  CalendarDays, MessageSquare, LogOut, Home, RefreshCw,
  CheckCircle, XCircle, Plus, Search, Edit, Trash2,
  Save, X, Eye, EyeOff, Image, Video, Link as LinkIcon,
  Upload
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
  "registrations", "residents", "announcements",
  "activities", "complaints"
];

const emptyData = {
  registrations: [],
  residents: [],
  announcements: [],
  activities: [],
  complaints: []
};

const emptyAnnouncement = {
  title: "",
  content: "",
  media_mode: "none",
  media_type: "image",
  media_url: "",
  is_published: false
};

function getYouTubeEmbed(url) {
  try {
    const parsed = new URL(url);
    let id = "";

    if (parsed.hostname.includes("youtu.be")) {
      id = parsed.pathname.slice(1);
    } else if (parsed.hostname.includes("youtube.com")) {
      id = parsed.searchParams.get("v") || "";

      if (parsed.pathname.startsWith("/embed/")) {
        id = parsed.pathname.split("/embed/")[1];
      }

      if (parsed.pathname.startsWith("/shorts/")) {
        id = parsed.pathname.split("/shorts/")[1];
      }
    }

    return id ? `https://www.youtube.com/embed/${id.split("?")[0]}` : "";
  } catch {
    return "";
  }
}

function MediaPreview({ url, type }) {
  if (!url) return null;

  const youtube = getYouTubeEmbed(url);

  if (youtube) {
    return (
      <div className="announcement-media-preview">
        <iframe
          src={youtube}
          title="Pratinjau video"
          allowFullScreen
        />
      </div>
    );
  }

  if (type === "video") {
    return (
      <div className="announcement-media-preview">
        <video src={url} controls playsInline />
      </div>
    );
  }

  return (
    <div className="announcement-media-preview">
      <img src={url} alt="Pratinjau pengumuman" />
    </div>
  );
}

export default function Dashboard({ session, profile, onLogout }) {
  const [active, setActive] = useState("overview");
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [roomDrafts, setRoomDrafts] = useState({});

  const [residentSearch, setResidentSearch] = useState("");
  const [residentFormOpen, setResidentFormOpen] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [residentForm, setResidentForm] = useState({
    full_name: "", nim: "", room_number: ""
  });

  const [announcementSearch, setAnnouncementSearch] = useState("");
  const [announcementFormOpen, setAnnouncementFormOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState(emptyAnnouncement);
  const [announcementFile, setAnnouncementFile] = useState(null);
  const [announcementPreview, setAnnouncementPreview] = useState("");
  const [oldMediaUrl, setOldMediaUrl] = useState("");

  async function loadData() {
    setLoading(true);
    setErrorMessage("");

    try {
      const results = await Promise.all(
        tableNames.map((table) =>
          supabase.from(table).select("*").order("created_at", { ascending: false })
        )
      );

      const next = { ...emptyData };
      const errors = [];

      results.forEach((result, index) => {
        if (result.error) {
          errors.push(tableNames[index]);
          console.error(result.error);
        } else {
          next[tableNames[index]] = result.data || [];
        }
      });

      setData(next);

      if (errors.length) {
        setErrorMessage(
          "Sebagian data tidak dapat dimuat: " + errors.join(", ")
        );
      }
    } catch (error) {
      setErrorMessage(error.message || "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // ==========================
  // PENGELOLAAN PENGHUNI
  // ==========================

  function openResidentForm(resident = null) {
    setEditingResident(resident?.id || null);
    setResidentForm({
      full_name: resident?.full_name || "",
      nim: resident?.nim || "",
      room_number: resident?.room_number || ""
    });
    setResidentFormOpen(true);
    setErrorMessage("");
    setNotice("");
  }

  async function saveResident(e) {
    e.preventDefault();

    const values = {
      full_name: residentForm.full_name.trim(),
      nim: residentForm.nim.trim(),
      room_number: residentForm.room_number.trim()
    };

    if (!values.full_name || !values.nim || !values.room_number) {
      setErrorMessage("Nama, NIM, dan nomor kamar wajib diisi.");
      return;
    }

    setActionLoading("resident-save");
    setErrorMessage("");
    setNotice("");

    try {
      let result;

      if (editingResident) {
        result = await supabase
          .from("residents")
          .update(values)
          .eq("id", editingResident);
      } else {
        result = await supabase
          .from("residents")
          .insert({ ...values, status: "aktif" });
      }

      if (result.error) throw result.error;

      setResidentFormOpen(false);
      setEditingResident(null);
      setNotice("Data penghuni berhasil disimpan.");
      await loadData();
    } catch (error) {
      setErrorMessage("Gagal menyimpan penghuni: " + error.message);
    } finally {
      setActionLoading("");
    }
  }

  async function deleteResident(resident) {
    if (!window.confirm(`Hapus data ${resident.full_name}?`)) return;

    setActionLoading("resident-delete");
    try {
      const { error } = await supabase
        .from("residents")
        .delete()
        .eq("id", resident.id);

      if (error) throw error;

      setNotice("Data penghuni berhasil dihapus.");
      await loadData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setActionLoading("");
    }
  }

  // ==========================
  // MEDIA PENGUMUMAN
  // ==========================

  function openAnnouncementForm(item = null) {
    setEditingAnnouncement(item?.id || null);
    setAnnouncementFile(null);
    setAnnouncementPreview(item?.media_url || "");
    setOldMediaUrl(item?.media_url || "");

    setAnnouncementForm({
      title: item?.title || "",
      content: item?.description || item?.content || "",
      media_mode: item?.media_url ? "url" : "none",
      media_type: item?.media_type || "image",
      media_url: item?.media_url || "",
      is_published: Boolean(item?.is_published)
    });

    setAnnouncementFormOpen(true);
    setErrorMessage("");
    setNotice("");
  }

  function closeAnnouncementForm() {
    if (announcementPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(announcementPreview);
    }

    setAnnouncementFormOpen(false);
    setEditingAnnouncement(null);
    setAnnouncementFile(null);
    setAnnouncementPreview("");
    setOldMediaUrl("");
    setAnnouncementForm(emptyAnnouncement);
  }

  function handleMediaFile(file) {
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setErrorMessage("Pilih file gambar atau video yang valid.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage("Ukuran file maksimal 50 MB.");
      return;
    }

    if (announcementPreview.startsWith("blob:")) {
      URL.revokeObjectURL(announcementPreview);
    }

    setAnnouncementFile(file);
    setAnnouncementPreview(URL.createObjectURL(file));

    setAnnouncementForm((previous) => ({
      ...previous,
      media_mode: "upload",
      media_type: isVideo ? "video" : "image",
      media_url: ""
    }));

    setErrorMessage("");
  }

  function removeAnnouncementMedia() {
    if (announcementPreview.startsWith("blob:")) {
      URL.revokeObjectURL(announcementPreview);
    }

    setAnnouncementFile(null);
    setAnnouncementPreview("");
    setAnnouncementForm((previous) => ({
      ...previous,
      media_mode: "none",
      media_url: ""
    }));
  }

  function getStoragePath(url) {
    if (!url) return null;

    const marker = "/storage/v1/object/public/announcement-media/";
    const index = url.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(url.slice(index + marker.length));
  }

  async function uploadAnnouncementMedia(file) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

    const { error } = await supabase.storage
      .from("announcement-media")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    const { data: publicData } = supabase.storage
      .from("announcement-media")
      .getPublicUrl(path);

    return publicData.publicUrl;
  }

  async function saveAnnouncement(e) {
    e.preventDefault();

    const title = announcementForm.title.trim();
    const content = announcementForm.content.trim();

    if (!title || !content) {
      setErrorMessage("Judul dan deskripsi wajib diisi.");
      return;
    }

    if (
      announcementForm.media_mode === "url" &&
      announcementForm.media_url.trim()
    ) {
      try {
        new URL(announcementForm.media_url.trim());
      } catch {
        setErrorMessage("Tautan media tidak valid. Gunakan URL lengkap.");
        return;
      }
    }

    setActionLoading("announcement-save");
    setErrorMessage("");
    setNotice("");

    let uploadedUrl = "";

    try {
      let mediaUrl = announcementForm.media_url.trim();
      let mediaType = announcementForm.media_mode === "none"
        ? "none"
        : announcementForm.media_type;

      if (announcementFile) {
        uploadedUrl = await uploadAnnouncementMedia(announcementFile);
        mediaUrl = uploadedUrl;
      }

      if (announcementForm.media_mode === "none") {
        mediaUrl = "";
        mediaType = "none";
      }

      const values = {
        title,
        content,
        description: content,
        media_url: mediaUrl || null,
        media_type: mediaType,
        is_published: announcementForm.is_published
      };

      if (editingAnnouncement) {
        const { error } = await supabase
          .from("announcements")
          .update(values)
          .eq("id", editingAnnouncement);

        if (error) throw error;

        if (
          oldMediaUrl &&
          oldMediaUrl !== mediaUrl &&
          getStoragePath(oldMediaUrl)
        ) {
          await supabase.storage
            .from("announcement-media")
            .remove([getStoragePath(oldMediaUrl)]);
        }

        setNotice("Pengumuman berhasil diperbarui.");
      } else {
        const { error } = await supabase
          .from("announcements")
          .insert({
            ...values,
            created_by: session?.user?.id || null
          });

        if (error) throw error;

        setNotice("Pengumuman berhasil ditambahkan.");
      }

      closeAnnouncementForm();
      await loadData();
    } catch (error) {
      console.error(error);

      if (uploadedUrl && getStoragePath(uploadedUrl)) {
        await supabase.storage
          .from("announcement-media")
          .remove([getStoragePath(uploadedUrl)]);
      }

      setErrorMessage("Gagal menyimpan pengumuman: " + error.message);
    } finally {
      setActionLoading("");
    }
  }

  async function toggleAnnouncement(item) {
    setActionLoading("announcement-toggle");

    try {
      const { error } = await supabase
        .from("announcements")
        .update({ is_published: !item.is_published })
        .eq("id", item.id);

      if (error) throw error;

      setNotice(
        item.is_published
          ? "Pengumuman disembunyikan."
          : "Pengumuman berhasil diterbitkan."
      );

      await loadData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setActionLoading("");
    }
  }

  async function deleteAnnouncement(item) {
    if (!window.confirm(`Hapus pengumuman "${item.title}"?`)) return;

    setActionLoading("announcement-delete");

    try {
      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", item.id);

      if (error) throw error;

      const path = getStoragePath(item.media_url);

      if (path) {
        const { error: storageError } = await supabase.storage
          .from("announcement-media")
          .remove([path]);

        if (storageError) {
          console.error("Media gagal dihapus:", storageError);
        }
      }

      setNotice("Pengumuman berhasil dihapus.");
      await loadData();
    } catch (error) {
      setErrorMessage("Gagal menghapus pengumuman: " + error.message);
    } finally {
      setActionLoading("");
    }
  }

  // ==========================
  // PENDAFTARAN
  // ==========================

  async function approveRegistration(registration) {
    const room = roomDrafts[registration.id]?.trim();

    if (!room) {
      setErrorMessage("Masukkan nomor kamar terlebih dahulu.");
      return;
    }

    if (!window.confirm(`Terima ${registration.full_name} di kamar ${room}?`)) return;

    setActionLoading("registration");

    try {
      const { data: existing, error: checkError } = await supabase
        .from("residents")
        .select("id")
        .eq("registration_id", registration.id)
        .limit(1);

      if (checkError) throw checkError;

      if (!existing?.length) {
        const { error } = await supabase.from("residents").insert({
          registration_id: registration.id,
          full_name: registration.full_name,
          nim: registration.nim,
          room_number: room,
          status: "aktif"
        });

        if (error) throw error;
      }

      const { error } = await supabase
        .from("registrations")
        .update({ status: "diterima" })
        .eq("id", registration.id);

      if (error) throw error;

      setNotice("Pendaftaran diterima dan data penghuni diperbarui.");
      setRoomDrafts((old) => ({ ...old, [registration.id]: "" }));
      await loadData();
    } catch (error) {
      setErrorMessage("Gagal menerima pendaftaran: " + error.message);
    } finally {
      setActionLoading("");
    }
  }

  async function rejectRegistration(registration) {
    if (!window.confirm(`Tolak pendaftaran ${registration.full_name}?`)) return;

    setActionLoading("registration");

    try {
      const { error } = await supabase
        .from("registrations")
        .update({ status: "ditolak" })
        .eq("id", registration.id);

      if (error) throw error;

      setNotice("Pendaftaran berhasil ditolak.");
      await loadData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setActionLoading("");
    }
  }

  // ==========================
  // KOMPONEN TAMPILAN
  // ==========================

  function renderTable(rows, columns) {
    if (!rows.length) return <p className="dashboard-empty">Belum ada data.</p>;

    return (
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id || i}>
                {columns.map((c) => (
                  <td key={c.key}>{row[c.key] == null ? "-" : String(row[c.key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function renderRegistrations() {
    if (!data.registrations.length) {
      return <p className="dashboard-empty">Belum ada pendaftaran.</p>;
    }

    return (
      <div className="dashboard-registration-list">
        {data.registrations.map((item) => {
          const waiting = (item.status || "menunggu") === "menunggu";

          return (
            <article className="registration-card" key={item.id}>
              <div className="registration-card-header">
                <div>
                  <h3>{item.full_name}</h3>
                  <p>NIM: {item.nim}</p>
                </div>
                <span className={`registration-status ${item.status || "menunggu"}`}>
                  {(item.status || "menunggu").toUpperCase()}
                </span>
              </div>

              <div className="registration-details">
                <div><small>Telepon</small><strong>{item.phone || "-"}</strong></div>
                <div><small>Fakultas</small><strong>{item.faculty || "-"}</strong></div>
                <div><small>Asal</small><strong>{item.origin || "-"}</strong></div>
                <div><small>Alasan</small><strong>{item.reason || "-"}</strong></div>
              </div>

              {waiting && (
                <div className="registration-actions">
                  <div className="registration-room-input">
                    <label>Nomor Kamar</label>
                    <input
                      placeholder="Contoh: A-01"
                      value={roomDrafts[item.id] || ""}
                      onChange={(e) => setRoomDrafts((old) => ({
                        ...old, [item.id]: e.target.value
                      }))}
                    />
                  </div>
                  <div className="registration-buttons">
                    <button className="registration-approve" onClick={() => approveRegistration(item)}>
                      <CheckCircle size={16} /> Terima
                    </button>
                    <button className="registration-reject" onClick={() => rejectRegistration(item)}>
                      <XCircle size={16} /> Tolak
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

  function renderResidents() {
    const search = residentSearch.toLowerCase();

    const rows = data.residents.filter((r) =>
      [r.full_name, r.nim, r.room_number]
        .some((v) => (v || "").toLowerCase().includes(search))
    );

    return (
      <div className="resident-management">
        <div className="resident-toolbar">
          <div className="resident-search">
            <Search size={18} />
            <input
              placeholder="Cari nama, NIM, atau kamar..."
              value={residentSearch}
              onChange={(e) => setResidentSearch(e.target.value)}
            />
          </div>
          <button className="resident-add-button" onClick={() => openResidentForm()}>
            <Plus size={17} /> Tambah Penghuni
          </button>
        </div>

        {residentFormOpen && (
          <form className="resident-form" onSubmit={saveResident}>
            <h3>{editingResident ? "Edit Penghuni" : "Tambah Penghuni"}</h3>
            <div className="resident-form-grid">
              <div>
                <label>Nama Lengkap</label>
                <input required value={residentForm.full_name}
                  onChange={(e) => setResidentForm({ ...residentForm, full_name: e.target.value })} />
              </div>
              <div>
                <label>NIM</label>
                <input required value={residentForm.nim}
                  onChange={(e) => setResidentForm({ ...residentForm, nim: e.target.value })} />
              </div>
              <div>
                <label>Nomor Kamar</label>
                <input required value={residentForm.room_number}
                  onChange={(e) => setResidentForm({ ...residentForm, room_number: e.target.value })} />
              </div>
            </div>
            <div className="resident-form-actions">
              <button type="button" className="resident-cancel-button"
                onClick={() => setResidentFormOpen(false)}>Batal</button>
              <button className="resident-save-button" disabled={actionLoading === "resident-save"}>
                <Save size={16} /> Simpan
              </button>
            </div>
          </form>
        )}

        <h3>Daftar Penghuni ({rows.length})</h3>

        {rows.length === 0 ? (
          <p className="dashboard-empty">Belum ada data penghuni.</p>
        ) : (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr><th>Nama</th><th>NIM</th><th>Kamar</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.full_name}</td>
                    <td>{r.nim}</td>
                    <td>{r.room_number}</td>
                    <td>{r.status || "aktif"}</td>
                    <td>
                      <div className="resident-row-actions">
                        <button className="resident-edit-button" onClick={() => openResidentForm(r)}>
                          <Edit size={15} /> Edit
                        </button>
                        <button className="resident-delete-button" onClick={() => deleteResident(r)}>
                          <Trash2 size={15} /> Hapus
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

  function renderAnnouncements() {
    const search = announcementSearch.toLowerCase();

    const rows = data.announcements.filter((a) =>
      [a.title, a.content, a.description]
        .some((v) => (v || "").toLowerCase().includes(search))
    );

    return (
      <div className="announcement-management">
        <div className="announcement-toolbar">
          <div className="announcement-search">
            <Search size={18} />
            <input
              placeholder="Cari pengumuman..."
              value={announcementSearch}
              onChange={(e) => setAnnouncementSearch(e.target.value)}
            />
          </div>
          <button className="announcement-add-button" onClick={() => openAnnouncementForm()}>
            <Plus size={17} /> Buat Pengumuman
          </button>
        </div>

        {announcementFormOpen && (
          <form className="announcement-form" onSubmit={saveAnnouncement}>
            <div className="announcement-form-heading">
              <h3>{editingAnnouncement ? "Edit Pengumuman" : "Pengumuman Baru"}</h3>
              <button type="button" onClick={closeAnnouncementForm}>
                <X size={18} />
              </button>
            </div>

            <div className="announcement-form-fields">
              <div>
                <label>Judul Pengumuman</label>
                <input
                  required
                  value={announcementForm.title}
                  placeholder="Masukkan judul pengumuman"
                  onChange={(e) => setAnnouncementForm({
                    ...announcementForm, title: e.target.value
                  })}
                />
              </div>

              <div>
                <label>Deskripsi Pengumuman</label>
                <textarea
                  required rows="5"
                  value={announcementForm.content}
                  placeholder="Tuliskan deskripsi pengumuman..."
                  onChange={(e) => setAnnouncementForm({
                    ...announcementForm, content: e.target.value
                  })}
                />
              </div>

              <div className="announcement-media-options">
                <label>Jenis Media</label>
                <select
                  value={announcementForm.media_mode}
                  onChange={(e) => {
                    setAnnouncementForm({
                      ...announcementForm,
                      media_mode: e.target.value,
                      media_url: ""
                    });
                    setAnnouncementFile(null);
                    setAnnouncementPreview("");
                  }}
                >
                  <option value="none">Tanpa media</option>
                  <option value="upload">Upload dari HP</option>
                  <option value="url">Masukkan tautan</option>
                </select>
              </div>

              {announcementForm.media_mode === "upload" && (
                <div className="announcement-upload">
                  <label>Upload gambar atau video (maksimal 50 MB)</label>
                  <label className="announcement-file-button">
                    <Upload size={18} /> Pilih Foto / Video
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                      onChange={(e) => handleMediaFile(e.target.files?.[0])}
                    />
                  </label>
                  {announcementFile && (
                    <p>{announcementFile.name}</p>
                  )}
                </div>
              )}

              {announcementForm.media_mode === "url" && (
                <>
                  <div>
                    <label>Jenis Media Tautan</label>
                    <select
                      value={announcementForm.media_type}
                      onChange={(e) => setAnnouncementForm({
                        ...announcementForm, media_type: e.target.value
                      })}
                    >
                      <option value="image">Gambar</option>
                      <option value="video">Video</option>
                    </select>
                  </div>
                  <div>
                    <label>URL Gambar atau Video</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={announcementForm.media_url}
                      onChange={(e) => {
                        const value = e.target.value;
                        setAnnouncementForm({
                          ...announcementForm, media_url: value
                        });
                        setAnnouncementPreview(value);
                      }}
                    />
                    <small>Untuk YouTube, tempel tautan video biasa.</small>
                  </div>
                </>
              )}

              {announcementPreview && (
                <div>
                  <label>Pratinjau Media</label>
                  <MediaPreview
                    url={announcementPreview}
                    type={announcementForm.media_type}
                  />
                  <button type="button" className="announcement-delete-button"
                    onClick={removeAnnouncementMedia}>
                    <X size={15} /> Hapus media dari pengumuman
                  </button>
                </div>
              )}

              <label className="announcement-publish-option">
                <input
                  type="checkbox"
                  checked={announcementForm.is_published}
                  onChange={(e) => setAnnouncementForm({
                    ...announcementForm, is_published: e.target.checked
                  })}
                />
                Terbitkan di halaman utama
              </label>
            </div>

            <div className="announcement-form-actions">
              <button type="button" className="announcement-cancel-button"
                onClick={closeAnnouncementForm}>Batal</button>
              <button className="announcement-save-button"
                disabled={actionLoading === "announcement-save"}>
                <Save size={16} />
                {actionLoading === "announcement-save" ? "Menyimpan..." : "Simpan Pengumuman"}
              </button>
            </div>
          </form>
        )}

        <h3>Daftar Pengumuman ({rows.length})</h3>

        {rows.length === 0 ? (
          <p className="dashboard-empty">Belum ada pengumuman.</p>
        ) : (
          <div className="announcement-list">
            {rows.map((item) => (
              <article className="announcement-card" key={item.id}>
                <div className="announcement-card-top">
                  <div>
                    <h3>{item.title}</h3>
                    <small>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString("id-ID", {
                            day: "numeric", month: "long", year: "numeric"
                          })
                        : ""}
                    </small>
                  </div>
                  <span className={`announcement-status ${item.is_published ? "published" : "draft"}`}>
                    {item.is_published ? "DITERBITKAN" : "DRAF"}
                  </span>
                </div>

                {(item.media_url) && (
                  <MediaPreview url={item.media_url} type={item.media_type} />
                )}

                <p className="announcement-card-content">
                  {item.description || item.content}
                </p>

                <div className="announcement-card-actions">
                  <button className="announcement-edit-button"
                    onClick={() => openAnnouncementForm(item)}>
                    <Edit size={15} /> Edit
                  </button>
                  <button className="announcement-toggle-button"
                    onClick={() => toggleAnnouncement(item)}>
                    {item.is_published ? <><EyeOff size={15} /> Sembunyikan</> : <><Eye size={15} /> Terbitkan</>}
                  </button>
                  <button className="announcement-delete-button"
                    onClick={() => deleteAnnouncement(item)}>
                    <Trash2 size={15} /> Hapus
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  const sections = {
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
          <div><strong>AMPLJ</strong><small>ADMIN PANEL</small></div>
        </div>

        <p className="dashboard-menu-title">MENU UTAMA</p>

        {menus.map((menu) => {
          const Icon = menu.icon;
          return (
            <button key={menu.id}
              className={`dashboard-menu ${active === menu.id ? "active" : ""}`}
              onClick={() => setActive(menu.id)}>
              <Icon size={18} /> {menu.label}
            </button>
          );
        })}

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
            <strong>{profile?.full_name || session?.user?.email || "Pengurus"}</strong>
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
              {menus.slice(1).map((menu) => {
                const Icon = menu.icon;
                return (
                  <button key={menu.id} className="dashboard-stat"
                    onClick={() => setActive(menu.id)}>
                    <Icon size={22} />
                    <strong>{data[menu.id]?.length || 0}</strong>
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
                <span className="dashboard-eyebrow">MANAJEMEN ASRAMA</span>
                <h2>
                  {active === "registrations" ? "Pendaftaran Mahasiswa"
                    : active === "residents" ? "Data Penghuni Asrama"
                    : active === "announcements" ? "Pengumuman"
                    : sections[active]?.title}
                </h2>
              </div>
              <button onClick={loadData} disabled={loading}>
                <RefreshCw size={16} /> Muat ulang
              </button>
            </div>

            {active === "registrations" ? renderRegistrations()
              : active === "residents" ? renderResidents()
              : active === "announcements" ? renderAnnouncements()
              : sections[active] && renderTable(
                  sections[active].rows, sections[active].columns
                )}
          </section>
        )}

        {loading && <p className="dashboard-message">Memuat data...</p>}
        {errorMessage && <p className="dashboard-message dashboard-error">{errorMessage}</p>}
        {notice && <p className="dashboard-message dashboard-success">{notice}</p>}

        <footer className="dashboard-footer">
          <Home size={15} /> AMPLJ © 2026 - Dashboard Pengurus
        </footer>
      </main>
    </div>
  );
}
