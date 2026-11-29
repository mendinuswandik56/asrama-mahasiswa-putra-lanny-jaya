
import React, { useState } from "react";
import { supabase } from "./supabase.js";
import { LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";

export default function Login({ onLogin, onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (loginError) {
        throw new Error("Email atau password tidak benar.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", data.user.id)
        .single();

      if (profileError) {
        throw new Error(
          "Gagal membaca profil: " + profileError.message
        );
      }

      if (!profile || !["admin", "pengurus"].includes(profile.role)) {
        await supabase.auth.signOut();
        throw new Error("Akun ini tidak memiliki akses pengurus.");
      }

      onLogin({
        user: data.user,
        profile,
        session: data.session
      });

    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={handleLogin}>
        <img
          src="/logo-amplj.png"
          alt="Logo AMPLJ"
          className="login-logo"
        />

        <h1>Login Pengurus</h1>
        <p>Asrama Mahasiswa Putra Lanny Jaya</p>

        <label>Email</label>
        <div className="login-input">
          <Mail size={18} />
          <input
            type="email"
            placeholder="Masukkan email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <label>Password</label>
        <div className="login-input">
          <LockKeyhole size={18} />
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Masukkan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label="Tampilkan password"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error && <div className="login-error">{error}</div>}

        <button className="login-submit" type="submit" disabled={loading}>
          {loading ? "Memeriksa..." : "Masuk"}
        </button>

        <button
          className="login-back"
          type="button"
          onClick={onBack}
        >
          Kembali ke Beranda
        </button>
      </form>
    </main>
  );
}
