import { useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Login failed");
      }

      const data = await response.json();
      
      // Store token and user info
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Redirect based on role
      if (data.user.role === "alumno") {
        router.push("/student/dashboard");
      } else {
        router.push("/admin/dashboard");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Header */}
      <header className="header">
        <div className="container">
          <div style={{ fontSize: "24px", fontWeight: "700", color: "#333" }}>
            🎓 Athena Facilitator
          </div>
        </div>
      </header>

      {/* Main */}
      <main style={{ 
        minHeight: "calc(100vh - 60px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px"
      }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>
          {/* Login Card */}
          <div className="card">
            <h1 style={{ 
              fontSize: "28px", 
              fontWeight: "600",
              marginBottom: "8px",
              textAlign: "center"
            }}>
              Iniciar Sesión
            </h1>
            <p style={{ 
              textAlign: "center",
              color: "#666",
              marginBottom: "32px",
              fontSize: "14px"
            }}>
              Ingresá con tu cuenta de administrador o profesor
            </p>

            <form onSubmit={handleLogin}>
              {/* Email */}
              <div style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  marginBottom: "8px",
                  fontSize: "14px",
                  fontWeight: "500",
                  color: "#333"
                }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  required
                  disabled={loading}
                  style={{ width: "100%" }}
                />
              </div>

              {/* Password */}
              <div style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  marginBottom: "8px",
                  fontSize: "14px",
                  fontWeight: "500",
                  color: "#333"
                }}>
                  Contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  style={{ width: "100%" }}
                />
              </div>

              {/* Error Message */}
              {error && (
                <div style={{ 
                  padding: "12px",
                  background: "#FFEBEE",
                  color: "#C62828",
                  borderRadius: "6px",
                  marginBottom: "20px",
                  fontSize: "14px"
                }}>
                  ⚠️ {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`btn ${loading ? 'btn-disabled' : 'btn-primary'}`}
                style={{ width: "100%", padding: "14px" }}
              >
                {loading ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          </div>

          {/* Demo Credentials */}
          <div style={{ 
            marginTop: "24px",
            padding: "16px",
            background: "white",
            borderRadius: "8px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.08)"
          }}>
            <div style={{ 
              fontSize: "12px",
              color: "#666",
              marginBottom: "12px",
              fontWeight: "600",
              textTransform: "uppercase",
              letterSpacing: "0.5px"
            }}>
              🔑 Credenciales de Demo
            </div>
            
            <div style={{ fontSize: "13px", color: "#333", lineHeight: "1.8" }}>
              <div><strong>Admin:</strong> admin@yoplabs.com / admin123</div>
              <div><strong>Profesor:</strong> profesor@yoplabs.com / profe123</div>
              <div><strong>Alumno:</strong> juan@ejemplo.com / alumno123</div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
