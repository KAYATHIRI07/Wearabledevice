import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

export default function ForgotPassword() {
  const [form, setForm] = useState({ email: "", newPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (form.newPassword.length < 6) return setError("Password must be at least 6 characters");
    setLoading(true);
    try {
      const { data } = await axios.post("/api/forgot-password", form);
      setSuccess(data.message + " — you can now log in.");
    } catch (err) {
      setError(err.response?.data?.error || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Reset Password</h1>
        <p className="subtitle">Enter your email and a new password</p>

        {error   && <div className="error-msg">{error}</div>}
        {success && <div className="success-msg">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" placeholder="you@example.com"
              value={form.email} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input name="newPassword" type="password" placeholder="Min. 6 characters"
              value={form.newPassword} onChange={handleChange} required />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Updating…" : "Update Password"}
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}
