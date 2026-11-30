
import React, { useState, useEffect } from "react";
import {
  Menu, X, ArrowUpRight, ArrowRight, MapPin, Phone, Mail,
  BookOpen, Users, HeartHandshake, Wifi, Utensils,
  BedDouble, Dumbbell, ChevronRight, Instagram,
  Share2, MessageCircle, Send
} from "lucide-react";

import { supabase } from "./supabase.js";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";

const navItems = [
  ["Beranda", "beranda"],
  ["Pengumuman", "pengumuman"],
  ["Profil", "profil"],
  ["Fasilitas", "fasilitas"],
  ["Kegiatan", "kegiatan"],
  ["Galeri", "galeri"],
  ["Pengurus", "pengurus"],
  ["Pendaftaran", "pendaftaran"],
  ["Kontak", "kontak"]
];

const facilities = [
  {
    icon: BedDouble,
    title: "Kamar Hunian",
    desc: "Ruang istirahat untuk mendukung kenyamanan penghuni asrama."
  },
  {
    icon: BookOpen,
    title: "Ruang Belajar",
    desc: "Area untuk membaca, berdiskusi, dan mengerjakan tugas bersama."
  },
  {
    icon: Utensils,
    title: "Dapur Bersama",
    desc: "Fasilitas memasak dan makan untuk kebutuhan sehari-hari."
  },
  {
    icon: Wifi,
    title: "Akses Internet",
    desc: "Dukungan konektivitas untuk mencari referensi dan belajar."
  },
  {
    icon: Users,
    title: "Ruang Kebersamaan",
    desc: "Tempat berkumpul, rapat, dan membangun kekeluargaan."
  },
  {
    icon: Dumbbell,
    title: "Area Aktivitas",
    desc: "Ruang untuk aktivitas fisik dan kegiatan bersama."
  }
];

const activities = [
  {
    number: "01",
    title: "Belajar Bersama",
    text: "Membangun budaya belajar, saling membantu, dan berbagi pengetahuan."
  },
  {
    number: "02",
    title: "Ibadah dan Kerohanian",
    text: "Mempererat iman, karakter, dan nilai-nilai kebersamaan."
  },
  {
    number: "03",
    title: "Kerja Bakti",
    text: "Menjaga kebersihan serta menciptakan lingkungan asrama yang nyaman."
  }
];

const gallery = [
  { title: "Lingkungan Asrama", url: "/asrama-lanny-jaya.jpg" },
  { title: "Kebersamaan Mahasiswa", url: "/kegiatan-kebersamaan.jpg" },
  { title: "Dokumentasi Perayaan Asrama", url: "/dokumentasi-kegiatan-asrama.jpg" },
  { title: "Pelantikan Pengurus AMPLJ 2026/2027", url: "/pengurus-amplj-2026.jpg" }
];

const leaders = [
  { name: "Leyum Jigibalom", role: "Ketua Umum" },
  { name: "Pranto Jigibalom", role: "Wakil Ketua I" },
  { name: "Remix Kogoya", role: "Sekretaris Umum" },
  { name: "Candrak Tabuni", role: "Wakil Sekretaris I" },
  { name: "Samuel Yikwa", role: "Bendahara Umum" },
  { name: "Ifan Wenda", role: "Wakil Bendahara I" }
];

// MENGUBAH TAUTAN YOUTUBE ATAU VIMEO MENJADI URL EMBED
function getVideoEmbedUrl(url) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const videoId = parsed.pathname.split("/").filter(Boolean)[0];

      return videoId
        ? `https://www.youtube.com/embed/${videoId}`
        : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        const videoId = parsed.searchParams.get("v");

        return videoId
          ? `https://www.youtube.com/embed/${videoId}`
          : null;
      }

      if (parsed.pathname.startsWith("/embed/")) {
        return url;
      }

      if (parsed.pathname.startsWith("/shorts/")) {
        const videoId = parsed.pathname.split("/")[2];

        return videoId
          ? `https://www.youtube.com/embed/${videoId}`
          : null;
      }
    }

    if (host === "vimeo.com") {
      const videoId = parsed.pathname.split("/").filter(Boolean)[0];

      return videoId && /^\d+$/.test(videoId)
        ? `https://player.vimeo.com/video/${videoId}`
        : null;
    }

    if (host === "player.vimeo.com") {
      return url;
    }

    return null;
  } catch {
    return null;
  }
}

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false
}) {
  return (
    <div className={`section-heading ${light ? "light" : ""}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

// MEDIA PENGUMUMAN
function AnnouncementMedia({ item }) {
  if (!item.media_url || item.media_type === "none") {
    return null;
  }

  if (item.media_type === "image") {
    return (
      <img
        className="announcement-public-image"
        src={item.media_url}
        alt={item.title || "Foto pengumuman AMPLJ"}
        loading="lazy"
      />
    );
  }

  if (item.media_type === "video") {
    const embedUrl = getVideoEmbedUrl(item.media_url);

    if (embedUrl) {
      return (
        <iframe
          className="announcement-video-frame"
          src={embedUrl}
          title={item.title || "Video pengumuman AMPLJ"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      );
    }

    return (
      <video
        className="announcement-public-video"
        src={item.media_url}
        controls
        playsInline
        preload="metadata"
      >
        Browser tidak mendukung pemutaran video.
      </video>
    );
  }

  return null;
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(null);

  // FORM PENDAFTARAN
  const [registrationForm, setRegistrationForm] = useState({
    full_name: "",
    nim: "",
    phone: "",
    faculty: "",
    origin: "",
    reason: ""
  });

  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  // STATE PENGUMUMAN
  const [announcements, setAnnouncements] = useState([]);
  const [announcementLoading, setAnnouncementLoading] = useState(true);
  const [announcementError, setAnnouncementError] = useState("");

  // STATE KOMENTAR
  const [announcementComments, setAnnouncementComments] = useState({});
  const [commentOpen, setCommentOpen] = useState({});
  const [commentForms, setCommentForms] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [commentErrors, setCommentErrors] = useState({});

  // STATE AUTENTIKASI
  const [view, setView] = useState("home");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  // =====================================
  // MENGAMBIL PENGUMUMAN DARI SUPABASE
  // =====================================

  useEffect(() => {
    let mounted = true;

    async function loadAnnouncements() {
      try {
        const { data, error } = await supabase
          .from("announcements")
          .select(
            "id, title, content, media_type, media_source, media_url, created_at"
          )
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (mounted) {
          setAnnouncements(data || []);
          setAnnouncementError("");
        }
      } catch (error) {
        console.error("Gagal mengambil pengumuman:", error);

        if (mounted) {
          setAnnouncementError(
            "Pengumuman belum dapat dimuat. Silakan muat ulang halaman."
          );
        }
      } finally {
        if (mounted) {
          setAnnouncementLoading(false);
        }
      }
    }

    loadAnnouncements();

    return () => {
      mounted = false;
    };
  }, []);

  // =====================================
  // MEMBAGIKAN PENGUMUMAN
  // =====================================

  async function handleShareAnnouncement(item) {
    const announcementUrl =
      `${window.location.origin}${window.location.pathname}#pengumuman-${item.id}`;

    const shareText =
      `${item.title}\n\n${item.content}\n\nInformasi resmi AMPLJ:\n${announcementUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: item.content,
          url: announcementUrl
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Gagal membagikan:", error);
        }
      }
    } else {
      const whatsappUrl =
        `https://wa.me/?text=${encodeURIComponent(shareText)}`;

      window.open(
        whatsappUrl,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  // =====================================
  // MEMUAT KOMENTAR PENGUMUMAN
  // =====================================

  async function loadAnnouncementComments(announcementId) {
    const id = String(announcementId);

    try {
      setCommentLoading((previous) => ({
        ...previous,
        [id]: true
      }));

      setCommentErrors((previous) => ({
        ...previous,
        [id]: ""
      }));

      const { data, error } = await supabase
        .from("announcement_comments")
        .select(
          "id, announcement_id, commenter_name, content, created_at"
        )
        .eq("announcement_id", id)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAnnouncementComments((previous) => ({
        ...previous,
        [id]: data || []
      }));
    } catch (error) {
      console.error("Gagal mengambil komentar:", error);

      setCommentErrors((previous) => ({
        ...previous,
        [id]: "Komentar belum dapat dimuat. Silakan coba lagi."
      }));
    } finally {
      setCommentLoading((previous) => ({
        ...previous,
        [id]: false
      }));
    }
  }

  // =====================================
  // MEMBUKA DAN MENUTUP KOMENTAR
  // =====================================

  async function toggleAnnouncementComments(announcementId) {
    const id = String(announcementId);
    const willOpen = !commentOpen[id];

    setCommentOpen((previous) => ({
      ...previous,
      [id]: willOpen
    }));

    if (willOpen && !announcementComments[id]) {
      await loadAnnouncementComments(id);
    }
  }

  // =====================================
  // MENGIRIM KOMENTAR
  // =====================================

  async function handleCommentSubmit(e, item) {
    e.preventDefault();

    const id = String(item.id);

    const form = commentForms[id] || {
      name: "",
      content: ""
    };

    const name = form.name.trim();
    const content = form.content.trim();

    if (name.length < 2 || name.length > 80) {
      setCommentErrors((previous) => ({
        ...previous,
        [id]: "Nama harus terdiri dari 2 sampai 80 karakter."
      }));
      return;
    }

    if (content.length < 2 || content.length > 1000) {
      setCommentErrors((previous) => ({
        ...previous,
        [id]: "Komentar harus terdiri dari 2 sampai 1.000 karakter."
      }));
      return;
    }

    try {
      setCommentLoading((previous) => ({
        ...previous,
        [id]: true
      }));

      setCommentErrors((previous) => ({
        ...previous,
        [id]: ""
      }));

      const { data, error } = await supabase
        .from("announcement_comments")
        .insert({
          announcement_id: id,
          commenter_name: name,
          content: content
        })
        .select(
          "id, announcement_id, commenter_name, content, created_at"
        )
        .single();

      if (error) throw error;

      setAnnouncementComments((previous) => ({
        ...previous,
        [id]: [data, ...(previous[id] || [])]
      }));

      setCommentForms((previous) => ({
        ...previous,
        [id]: {
          name: "",
          content: ""
        }
      }));
    } catch (error) {
      console.error("Gagal mengirim komentar:", error);

      setCommentErrors((previous) => ({
        ...previous,
        [id]: "Komentar gagal dikirim: " + error.message
      }));
    } finally {
      setCommentLoading((previous) => ({
        ...previous,
        [id]: false
      }));
    }
  }

  // =====================================
  // MENGIRIM PENDAFTARAN MAHASISWA
  // =====================================

  async function handleRegistration(e) {
    e.preventDefault();

    if (registrationLoading) return;

    setRegistrationLoading(true);
    setRegistrationMessage("");
    setRegistrationSuccess(false);

    try {
      const { error } = await supabase
        .from("registrations")
        .insert({
          full_name: registrationForm.full_name.trim(),
          nim: registrationForm.nim.trim(),
          phone: registrationForm.phone.trim(),
          faculty: registrationForm.faculty.trim(),
          origin: registrationForm.origin.trim(),
          reason: registrationForm.reason.trim()
        });

      if (error) throw error;

      setRegistrationSuccess(true);

      setRegistrationMessage(
        "Pendaftaran berhasil dikirim! Silakan menunggu verifikasi dari pengurus AMPLJ."
      );

      setRegistrationForm({
        full_name: "",
        nim: "",
        phone: "",
        faculty: "",
        origin: "",
        reason: ""
      });
    } catch (error) {
      console.error("Pendaftaran gagal:", error);

      setRegistrationSuccess(false);

      setRegistrationMessage(
        "Pendaftaran gagal dikirim: " + error.message
      );
    } finally {
      setRegistrationLoading(false);
    }
  }

  // =====================================
  // MEMERIKSA SESI LOGIN SUPABASE
  // =====================================

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (!mounted) return;

        if (error) {
          console.error("Gagal memeriksa sesi:", error);
          setSession(null);
        } else {
          setSession(data.session);
        }
      } catch (error) {
        console.error("Kesalahan autentikasi:", error);

        if (mounted) {
          setSession(null);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      if (event === "SIGNED_IN") {
        return;
      }

      if (event === "SIGNED_OUT") {
        setSession(null);
        setProfile(null);
        setProfileLoading(false);
        setView("home");
        return;
      }

      if (event === "TOKEN_REFRESHED" && newSession) {
        setSession(newSession);
      }
    });

    initializeAuth();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // =====================================
  // MEMERIKSA PROFIL DAN HAK AKSES
  // =====================================

  useEffect(() => {
    let active = true;

    async function checkProfile() {
      if (authLoading) return;

      if (!session) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      if (
        profile &&
        ["admin", "pengurus"].includes(profile.role)
      ) {
        setProfileLoading(false);
        setView("dashboard");
        return;
      }

      setProfileLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", session.user.id)
          .single();

        if (!active) return;

        if (
          error ||
          !data ||
          !["admin", "pengurus"].includes(data.role)
        ) {
          console.error("Pemeriksaan profil gagal:", error);

          setProfile(null);
          setView("home");

          await supabase.auth.signOut();
          return;
        }

        setProfile(data);
        setView("dashboard");
      } catch (error) {
        console.error("Kesalahan pemeriksaan profil:", error);

        if (active) {
          setProfile(null);
          setView("home");
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    checkProfile();

    return () => {
      active = false;
    };
  }, [session, profile, authLoading]);

  // =====================================
  // KELUAR DARI DASHBOARD
  // =====================================

  async function handleLogout() {
    await supabase.auth.signOut();

    setSession(null);
    setProfile(null);
    setView("home");
  }

  // =====================================
  // PEMERIKSAAN AWAL
  // =====================================

  if (authLoading || profileLoading) {
    return (
      <div className="login-page">
        <div className="login-card">
          <img
            src="/logo-amplj.png"
            alt="Logo AMPLJ"
            className="login-logo"
          />
          <h1>AMPLJ</h1>
          <p>Memeriksa sesi login...</p>
        </div>
      </div>
    );
  }

  // =====================================
  // HALAMAN LOGIN PENGURUS
  // =====================================

  if (view === "login") {
    return (
      <Login
        onLogin={({ session: newSession, profile: newProfile }) => {
          setSession(newSession);
          setProfile(newProfile);
          setView("dashboard");
        }}
        onBack={() => setView("home")}
      />
    );
  }

  // =====================================
  // HALAMAN DASHBOARD
  // =====================================

  if (view === "dashboard" && session && profile) {
    return (
      <Dashboard
        session={session}
        profile={profile}
        onLogout={handleLogout}
      />
    );
  }

  // =====================================
  // WEBSITE UTAMA AMPLJ
  // =====================================

  return (
    <div>
      {/* TOPLINE */}
      <div className="topline">
        <div className="container topline-inner">
          <span>
            <MapPin size={14} /> Jayapura, Papua, Indonesia
          </span>

          <span className="topline-note">
            Rumah bersama untuk bertumbuh dan meraih masa depan
          </span>
        </div>
      </div>

      {/* NAVBAR */}
      <header className="navbar">
        <div className="container nav-inner">
          <a
            className="brand"
            href="#beranda"
            onClick={closeMenu}
          >
            <img
              className="brand-logo"
              src="/logo-amplj.png"
              alt="Logo AMPLJ"
            />

            <div>
              <strong>ASRAMA PUTRA</strong>
              <small>LANNY JAYA</small>
            </div>
          </a>

          <button
            className="mobile-toggle"
            aria-label="Buka menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <nav className={menuOpen ? "nav-links open" : "nav-links"}>
            {navItems.map(([label, id]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={closeMenu}
              >
                {label}
              </a>
            ))}

            <a
              className="nav-cta"
              href="#kontak"
              onClick={closeMenu}
            >
              Hubungi Kami <ArrowUpRight size={16} />
            </a>

            <a
              className="nav-cta"
              href="#login"
              onClick={(e) => {
                e.preventDefault();
                setView("login");
                closeMenu();
              }}
            >
              Login Pengurus <ArrowUpRight size={16} />
            </a>
          </nav>
        </div>
      </header>

      <main>
        {/* BERANDA */}
        <section className="hero" id="beranda">
          <div className="hero-overlay" />

          <div className="container hero-content">
            <span className="hero-tag">
              <span /> IDENTITAS • PERSAUDARAAN • MASA DEPAN
            </span>

            <h1>
              Tempat Bertumbuh,
              <br />
              <em>Rumah untuk</em> Masa Depan.
            </h1>

            <p>
              Selamat datang di Asrama Mahasiswa Putra Lanny Jaya.
              Ruang untuk belajar, membangun karakter, dan mempererat
              persaudaraan mahasiswa Lanny Jaya di Jayapura.
            </p>

            <div className="hero-actions">
              <a className="button button-gold" href="#profil">
                Jelajahi Asrama <ArrowRight size={17} />
              </a>

              <a className="button button-outline" href="#pendaftaran">
                Informasi Pendaftaran
              </a>
            </div>

            <div className="hero-foot">
              <span>01 / 04</span>
              <span className="hero-line" />
            </div>
          </div>

          <div className="hero-stamp">
            <span>BERSAMA</span>

            <strong>
              LANNY
              <br />
              JAYA
            </strong>

            <span>PAPUA · INDONESIA</span>
          </div>
        </section>

        {/* PENGUMUMAN TERBARU */}
        <section
          className="announcement-section section-pad"
          id="pengumuman"
        >
          <div className="container">
            <SectionHeading
              eyebrow="INFORMASI ASRAMA"
              title="Pengumuman terbaru."
              description="Informasi dan pemberitahuan resmi dari pengurus Asrama Mahasiswa Putra Lanny Jaya."
            />

            {announcementLoading && announcements.length === 0 ? (
              <p className="announcement-status">
                Memuat pengumuman...
              </p>
            ) : announcements.length === 0 ? (
              <p className="announcement-status">
                {announcementError ||
                  "Belum ada pengumuman yang diterbitkan."}
              </p>
            ) : (
              <>
                {announcementError && (
                  <p className="announcement-status announcement-warning">
                    {announcementError}
                  </p>
                )}

                <div className="announcement-grid">
                  {announcements.map((item) => {
                    const id = String(item.id);

                    const comments =
                      announcementComments[id] || [];

                    const form = commentForms[id] || {
                      name: "",
                      content: ""
                    };

                    return (
                      <article
                        className="announcement-card"
                        key={item.id}
                        id={`pengumuman-${item.id}`}
                      >
                        <div className="announcement-card-top">
                          <span className="announcement-label">
                            PENGUMUMAN AMPLJ
                          </span>

                          <span className="announcement-date">
                            {item.created_at
                              ? new Date(
                                  item.created_at
                                ).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric"
                                })
                              : ""}
                          </span>
                        </div>

                        <AnnouncementMedia item={item} />

                        <h3>{item.title}</h3>

                        <p className="announcement-card-content">
                          {item.content}
                        </p>

                        {/* TOMBOL BAGIKAN DAN KOMENTAR */}
                        <div className="announcement-actions">
                          <button
                            type="button"
                            className="announcement-action-button"
                            onClick={() =>
                              handleShareAnnouncement(item)
                            }
                          >
                            <Share2 size={17} />
                            Bagikan
                          </button>

                          <button
                            type="button"
                            className="announcement-action-button"
                            onClick={() =>
                              toggleAnnouncementComments(item.id)
                            }
                          >
                            <MessageCircle size={17} />
                            Komentar ({comments.length})
                          </button>
                        </div>

                        {/* AREA KOMENTAR */}
                        {commentOpen[id] && (
                          <div className="announcement-comments">
                            <h4>
                              <MessageCircle size={18} />
                              Komentar Pengunjung
                            </h4>

                            <form
                              className="announcement-comment-form"
                              onSubmit={(e) =>
                                handleCommentSubmit(e, item)
                              }
                            >
                              <input
                                type="text"
                                placeholder="Nama kamu"
                                maxLength={80}
                                value={form.name}
                                onChange={(e) =>
                                  setCommentForms((previous) => ({
                                    ...previous,
                                    [id]: {
                                      ...form,
                                      name: e.target.value
                                    }
                                  }))
                                }
                                required
                              />

                              <textarea
                                rows="3"
                                placeholder="Tulis komentar..."
                                maxLength={1000}
                                value={form.content}
                                onChange={(e) =>
                                  setCommentForms((previous) => ({
                                    ...previous,
                                    [id]: {
                                      ...form,
                                      content: e.target.value
                                    }
                                  }))
                                }
                                required
                              />

                              <button
                                type="submit"
                                className="announcement-send-button"
                                disabled={!!commentLoading[id]}
                              >
                                <Send size={16} />

                                {commentLoading[id]
                                  ? "Mengirim..."
                                  : "Kirim Komentar"}
                              </button>
                            </form>

                            {commentErrors[id] && (
                              <p className="announcement-comment-error">
                                {commentErrors[id]}
                              </p>
                            )}

                            {commentLoading[id] &&
                            comments.length === 0 ? (
                              <p className="announcement-comment-empty">
                                Memuat komentar...
                              </p>
                            ) : comments.length === 0 ? (
                              <p className="announcement-comment-empty">
                                Belum ada komentar. Jadilah yang pertama!
                              </p>
                            ) : (
                              <div className="announcement-comment-list">
                                {comments.map((comment) => (
                                  <div
                                    className="announcement-comment-item"
                                    key={comment.id}
                                  >
                                    <div className="announcement-comment-avatar">
                                      {comment.commenter_name
                                        .charAt(0)
                                        .toUpperCase()}
                                    </div>

                                    <div className="announcement-comment-body">
                                      <div className="announcement-comment-meta">
                                        <strong>
                                          {comment.commenter_name}
                                        </strong>

                                        <small>
                                          {new Date(
                                            comment.created_at
                                          ).toLocaleDateString(
                                            "id-ID",
                                            {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric"
                                            }
                                          )}
                                        </small>
                                      </div>

                                      <p>{comment.content}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>

        {/* PROFIL */}
        <section className="intro section-pad" id="profil">
          <div className="container intro-grid">
            <div className="intro-visual">
              <img
                src="/asrama-lanny-jaya.jpg"
                alt="Gedung Asrama Mahasiswa Putra Lanny Jaya di Jayapura"
              />

              <div className="visual-caption">
                <img
                  className="caption-logo"
                  src="/logo-amplj.png"
                  alt="Logo AMPLJ"
                />

                <div>
                  <b>ASRAMA MAHASISWA</b>
                  <small>PUTRA LANNY JAYA</small>
                </div>
              </div>
            </div>

            <div className="intro-copy">
              <SectionHeading
                eyebrow="MENGENAL KAMI"
                title="Lebih dari sekadar tempat tinggal."
                description="Asrama sebagai rumah kedua, tempat membangun kebersamaan dan mempersiapkan masa depan."
              />

              <p className="body-copy">
                Asrama Mahasiswa Putra Lanny Jaya merupakan tempat tinggal
                dan wadah pembinaan bagi mahasiswa asal Kabupaten Lanny Jaya
                yang sedang menempuh pendidikan. Di sini, mahasiswa
                diharapkan dapat saling mendukung dalam proses belajar,
                mengembangkan potensi, serta menjaga nilai persaudaraan
                dan budaya.
              </p>

              <div className="values">
                <div>
                  <HeartHandshake />
                  <b>Kekeluargaan</b>
                  <small>Menjaga persaudaraan dan saling peduli.</small>
                </div>

                <div>
                  <BookOpen />
                  <b>Pengembangan Diri</b>
                  <small>Mendorong semangat belajar dan berprestasi.</small>
                </div>
              </div>

              <a className="text-link" href="#kegiatan">
                Kenali kegiatan kami <ArrowUpRight size={17} />
              </a>
            </div>
          </div>
        </section>

        {/* MISI */}
        <section className="mission-band">
          <div className="container mission-inner">
            <div>
              <span className="eyebrow">ARAH DAN TUJUAN</span>

              <h2>
                Bertumbuh bersama,
                <br />
                <em>melangkah lebih jauh.</em>
              </h2>
            </div>

            <p>
              Menjadi lingkungan yang mendukung kehidupan mahasiswa yang
              disiplin, mandiri, berkarakter, dan memiliki semangat untuk
              berkontribusi bagi daerah serta masyarakat.
            </p>
          </div>
        </section>

        {/* FASILITAS */}
        <section className="section-pad facilities" id="fasilitas">
          <div className="container">
            <SectionHeading
              eyebrow="LINGKUNGAN ASRAMA"
              title="Fasilitas untuk mendukung keseharian."
              description="Kenali fasilitas yang dapat menunjang aktivitas, kenyamanan, dan proses belajar penghuni."
            />

            <div className="facility-grid">
              {facilities.map(
                ({ icon: Icon, title, desc }, i) => (
                  <article className="facility-card" key={title}>
                    <div className="facility-top">
                      <span>0{i + 1}</span>
                      <Icon size={25} />
                    </div>

                    <h3>{title}</h3>
                    <p>{desc}</p>
                    <span className="card-rule" />
                  </article>
                )
              )}
            </div>

            <p className="small-note">
              *Daftar fasilitas di atas merupakan contoh dan perlu
              disesuaikan dengan kondisi asrama sebenarnya.
            </p>
          </div>
        </section>

        {/* KEGIATAN */}
        <section className="activities section-pad" id="kegiatan">
          <div className="container activities-grid">
            <div className="activities-intro">
              <SectionHeading
                eyebrow="KEHIDUPAN MAHASISWA"
                title="Ruang untuk saling menguatkan."
                description="Kegiatan positif menjadi bagian penting dalam membangun karakter, kedisiplinan, dan rasa kekeluargaan."
              />

              <a className="button button-dark" href="#galeri">
                Lihat Galeri <ArrowRight size={17} />
              </a>
            </div>

            <div className="activity-list">
              {activities.map((a) => (
                <article className="activity-item" key={a.number}>
                  <span>{a.number}</span>

                  <div>
                    <h3>{a.title}</h3>
                    <p>{a.text}</p>
                  </div>

                  <ChevronRight />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* GALERI */}
        <section className="gallery-section section-pad" id="galeri">
          <div className="container">
            <div className="gallery-heading">
              <SectionHeading
                eyebrow="CERITA KAMI"
                title="Galeri asrama."
                description="Dokumentasi lingkungan asrama dan kebersamaan mahasiswa yang telah dibagikan."
              />
            </div>

            <div className="gallery-grid">
              {gallery.map((item, i) => (
                <button
                  className={`gallery-item gallery-${i + 1}`}
                  key={item.title}
                  onClick={() => setActiveImage(item)}
                >
                  <img src={item.url} alt={item.title} />

                  <span>
                    {item.title}
                    <ArrowUpRight size={17} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* PENGURUS */}
        <section className="leaders section-pad" id="pengurus">
          <div className="container leaders-inner">
            <div>
              <SectionHeading
                eyebrow="PENGELOLA ASRAMA"
                title="Berkenalan dengan pengurus."
                description="Pengurus berperan membantu mengelola kegiatan dan menjaga kehidupan asrama berjalan dengan baik."
              />
            </div>

            <div className="leaders-content">
              <div className="leader-roster">
                {leaders.map((leader, index) => (
                  <article
                    className="roster-item"
                    key={leader.role}
                  >
                    <span className="roster-number">
                      0{index + 1}
                    </span>

                    <div>
                      <h3>{leader.name}</h3>
                      <p>{leader.role}</p>
                    </div>
                  </article>
                ))}
              </div>

              <p className="leader-period">
                Badan Pengurus Asrama Mahasiswa Putra Lanny Jaya (AMPLJ)
                Tahun 2026/2027
              </p>

              <img
                className="leadership-poster"
                src="/pengurus-amplj-2026.jpg"
                alt="Dokumentasi pengurus AMPLJ tahun 2026/2027"
              />
            </div>
          </div>
        </section>

        {/* PENDAFTARAN */}
        <section
          className="registration-section section-pad"
          id="pendaftaran"
        >
          <div className="container registration-layout">
            <div className="registration-intro">
              <SectionHeading
                eyebrow="PENERIMAAN MAHASISWA"
                title="Bergabung bersama keluarga AMPLJ."
                description="Mahasiswa asal Kabupaten Lanny Jaya yang sedang menempuh pendidikan di Jayapura dapat mengisi formulir pendaftaran berikut."
              />

              <div className="registration-info">
                <Users size={25} />

                <div>
                  <b>Proses pendaftaran</b>

                  <p>
                    Isi data dengan benar. Pengurus akan memeriksa
                    pendaftaran dan menghubungi calon penghuni untuk
                    proses selanjutnya.
                  </p>
                </div>
              </div>

              <div className="registration-info">
                <HeartHandshake size={25} />

                <div>
                  <b>Verifikasi pengurus</b>

                  <p>
                    Pengiriman formulir belum berarti otomatis diterima
                    sebagai penghuni asrama.
                  </p>
                </div>
              </div>
            </div>

            <form
              className="public-registration-form"
              onSubmit={handleRegistration}
            >
              <div className="form-heading">
                <span className="eyebrow">
                  FORMULIR CALON PENGHUNI
                </span>

                <h3>Data pendaftaran</h3>
                <p>Lengkapi seluruh kolom di bawah ini.</p>
              </div>

              <label>
                Nama Lengkap

                <input
                  type="text"
                  placeholder="Masukkan nama lengkap"
                  value={registrationForm.full_name}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      full_name: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                NIM (Nomor Induk Mahasiswa)

                <input
                  type="text"
                  placeholder="Masukkan NIM"
                  value={registrationForm.nim}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      nim: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Nomor WhatsApp Aktif

                <input
                  type="tel"
                  placeholder="Contoh: 08xxxxxxxxxx"
                  value={registrationForm.phone}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      phone: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Fakultas / Perguruan Tinggi

                <input
                  type="text"
                  placeholder="Masukkan fakultas atau perguruan tinggi"
                  value={registrationForm.faculty}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      faculty: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Asal Distrik

                <input
                  type="text"
                  placeholder="Masukkan asal distrik di Lanny Jaya"
                  value={registrationForm.origin}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      origin: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Alasan Ingin Tinggal di Asrama

                <textarea
                  rows="4"
                  placeholder="Tuliskan alasan mendaftar sebagai penghuni asrama"
                  value={registrationForm.reason}
                  onChange={(e) =>
                    setRegistrationForm({
                      ...registrationForm,
                      reason: e.target.value
                    })
                  }
                  required
                />
              </label>

              {registrationMessage && (
                <div
                  className={
                    registrationSuccess
                      ? "registration-message success"
                      : "registration-message error"
                  }
                  role="status"
                >
                  {registrationMessage}
                </div>
              )}

              <button
                type="submit"
                className="button button-gold registration-submit"
                disabled={registrationLoading}
              >
                {registrationLoading
                  ? "Mengirim Pendaftaran..."
                  : "Kirim Formulir Pendaftaran"}

                {!registrationLoading && <ArrowRight size={17} />}
              </button>

              <small className="registration-disclaimer">
                Pastikan data yang dimasukkan sudah benar sebelum
                mengirim formulir.
              </small>
            </form>
          </div>
        </section>

        {/* KONTAK */}
        <section className="contact-section section-pad" id="kontak">
          <div className="container contact-grid">
            <div>
              <SectionHeading
                eyebrow="MARI TERHUBUNG"
                title="Ada yang ingin ditanyakan?"
                description="Hubungi pengurus untuk memperoleh informasi lebih lanjut mengenai asrama dan pendaftaran penghuni baru."
                light
              />

              <div className="contact-details">
                <div>
                  <MapPin />

                  <span>
                    <b>Alamat Asrama</b>

                    <small>
                      Perumnas 2, belakang PLTD Gunung, Kota Jayapura,
                      Papua, Indonesia.
                    </small>

                    <small>
                      <a
                        href="https://www.google.com/maps/search/?api=1&query=Perumnas+2+belakang+PLTD+Gunung+Jayapura"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Lihat petunjuk lokasi di Google Maps
                      </a>
                    </small>
                  </span>
                </div>

                <div>
                  <Phone />

                  <span>
                    <b>WhatsApp Pengurus</b>

                    <small>
                      <a
                        href="https://wa.me/6285213647620"
                        target="_blank"
                        rel="noreferrer"
                      >
                        0852 1364 7620
                      </a>
                    </small>
                  </span>
                </div>

                <div>
                  <Mail />

                  <span>
                    <b>Email</b>

                    <small>
                      <a href="mailto:kunumeaslan@gmail.com">
                        kunumeaslan@gmail.com
                      </a>
                    </small>
                  </span>
                </div>
              </div>
            </div>

            <div className="contact-panel">
              <span className="eyebrow">
                INFORMASI PENDAFTARAN
              </span>

              <h3>
                Ingin menjadi bagian dari keluarga asrama?
              </h3>

              <p>
                Silakan isi formulir pendaftaran atau hubungi pengurus
                untuk mengetahui persyaratan dan prosedur selanjutnya.
              </p>

              <a className="button button-gold" href="#pendaftaran">
                Isi Formulir Pendaftaran <ArrowUpRight size={17} />
              </a>

              <a
                className="button button-outline"
                href="https://wa.me/6285213647620"
                target="_blank"
                rel="noreferrer"
              >
                Hubungi via WhatsApp <ArrowUpRight size={17} />
              </a>

              <small>
                Kontak mengikuti informasi pengurus AMPLJ 2026/2027.
              </small>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="container footer-main">
          <a className="brand brand-footer" href="#beranda">
            <img
              className="brand-logo"
              src="/logo-amplj.png"
              alt="Logo AMPLJ"
            />

            <div>
              <strong>ASRAMA PUTRA</strong>
              <small>LANNY JAYA</small>
            </div>
          </a>

          <p>
            Rumah bersama untuk bertumbuh, belajar, dan meraih masa depan.
            <br />
            <small>@humas_kunumeaslan_amplj</small>
          </p>

          <div className="footer-social">
            <a
              href="https://www.instagram.com/humas_kunumeaslan_amplj/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram Humas"
            >
              <Instagram />
            </a>

            <a
              href="https://wa.me/6285213647620"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <Phone />
            </a>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} Asrama Mahasiswa Putra Lanny Jaya.
          </span>

          <a href="#beranda">Kembali ke atas ↑</a>
        </div>
      </footer>

      {/* LIGHTBOX GALERI */}
      {activeImage && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveImage(null)}
        >
          <button
            aria-label="Tutup gambar"
            onClick={() => setActiveImage(null)}
          >
            <X />
          </button>

          <img
            src={activeImage.url}
            alt={activeImage.title}
          />

          <span>{activeImage.title}</span>
        </div>
      )}
    </div>
  );
}

export default App;
