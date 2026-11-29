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

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) {
      setError("Email atau password tidak benar.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !["admin", "pengurus"].includes(profile.role)) {
      await supabase.auth.signOut();
      setError("Akun ini tidak memiliki akses pengurus.");
      setLoading(false);
      return;
    }

    onLogin({
      user: data.user,
      profile
    });

    setLoading(false);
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
