import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function ManageUsers() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [alumnos, setAlumnos] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Form state
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      router.push("/admin/login");
      return;
    }

    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    loadData(token);
  }, []);

  async function loadData(token) {
    try {
      // Load alumnos
      const alumnosRes = await fetch(`${API}/api/users?role=alumno`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (alumnosRes.ok) {
        const data = await alumnosRes.json();
        setAlumnos(data);
      }

      // Load courses
      const coursesRes = await fetch(`${API}/api/courses`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (coursesRes.ok) {
        const data = await coursesRes.json();
        setCourses(data);
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    
    if (!newUser.name.trim() || !newUser.email.trim() || !newUser.password.trim()) {
      alert("Completá todos los campos");
      return;
    }

    setCreating(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newUser,
          role: "alumno"
        })
      });

      if (response.ok) {
        // Reset form
        setNewUser({ name: "", email: "", password: "" });
        setShowCreateForm(false);
        // Reload data
        loadData(token);
      } else {
        const error = await response.json();
        alert(error.detail || "Error al crear alumno");
      }
    } catch (err) {
      alert("Error al crear alumno");
    } finally {
      setCreating(false);
    }
  }

  function getAlumnoCourses(alumnoId) {
    // Get courses where this alumno is enrolled
    // Note: We'd need an endpoint for this, for now return empty
    return [];
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
          <div>Cargando...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <header className="header">
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button
              onClick={() => router.push("/admin/dashboard")}
              style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", padding: "4px" }}
            >
              ←
            </button>
            <div style={{ fontSize: "20px", fontWeight: "700", color: "#333" }}>
              Gestionar Alumnos
            </div>
          </div>
          <span style={{ fontSize: "14px", color: "#666" }}>
            {user?.name}
          </span>
        </div>
      </header>

      {/* Main */}
      <main style={{ minHeight: "calc(100vh - 60px)", background: "#EEEEEE" }}>
        <div className="container" style={{ paddingTop: "32px", paddingBottom: "32px" }}>
          
          {/* Header with Create button */}
          <div style={{ 
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px"
          }}>
            <div>
              <h1 style={{ fontSize: "28px", fontWeight: "600", marginBottom: "4px" }}>
                Alumnos
              </h1>
              <p style={{ fontSize: "14px", color: "#666" }}>
                {alumnos.length} {alumnos.length === 1 ? "alumno registrado" : "alumnos registrados"}
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="btn btn-success"
              style={{ padding: "12px 24px" }}
            >
              {showCreateForm ? "Cancelar" : "+ Crear Alumno"}
            </button>
          </div>

          {/* Create Form */}
          {showCreateForm && (
            <div className="card" style={{ marginBottom: "24px" }}>
              <h3 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "16px" }}>
                Crear Nuevo Alumno
              </h3>
              <form onSubmit={handleCreateUser}>
                <div style={{ display: "grid", gap: "16px", marginBottom: "20px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "6px" }}>
                      Nombre Completo *
                    </label>
                    <input
                      type="text"
                      value={newUser.name}
                      onChange={e => setNewUser({ ...newUser, name: e.target.value })}
                      placeholder="Juan Pérez"
                      required
                      disabled={creating}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "6px" }}>
                      Email *
                    </label>
                    <input
                      type="email"
                      value={newUser.email}
                      onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                      placeholder="juan@ejemplo.com"
                      required
                      disabled={creating}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "14px", fontWeight: "600", marginBottom: "6px" }}>
                      Contraseña *
                    </label>
                    <input
                      type="password"
                      value={newUser.password}
                      onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                      placeholder="Mínimo 6 caracteres"
                      required
                      disabled={creating}
                      minLength={6}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={creating}
                  className={`btn ${creating ? 'btn-disabled' : 'btn-success'}`}
                  style={{ width: "100%", padding: "12px" }}
                >
                  {creating ? "Creando..." : "Crear Alumno"}
                </button>
              </form>
            </div>
          )}

          {/* List of Alumnos */}
          {alumnos.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: "64px", marginBottom: "16px" }}>•••</div>
              <h3 style={{ fontSize: "20px", marginBottom: "8px" }}>
                No hay alumnos registrados
              </h3>
              <p style={{ color: "#666", marginBottom: "24px" }}>
                Creá el primer alumno para comenzar
              </p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="btn btn-primary"
              >
                Crear Primer Alumno
              </button>
            </div>
          ) : (
            <div style={{ 
              display: "grid",
              gap: "16px"
            }}>
              {alumnos.map(alumno => {
                const alumnoCourses = getAlumnoCourses(alumno.id);
                
                return (
                  <div key={alumno.id} className="card">
                    <div style={{ 
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start"
                    }}>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "4px" }}>
                          {alumno.name}
                        </h3>
                        <p style={{ fontSize: "14px", color: "#666", marginBottom: "12px" }}>
                          {alumno.email}
                        </p>
                        <div style={{ 
                          display: "flex",
                          gap: "12px",
                          fontSize: "13px",
                          color: "#666"
                        }}>
                          <span>
                            <strong>Creado:</strong> {new Date(alumno.created_at).toLocaleDateString('es-AR')}
                          </span>
                          <span>
                            <strong>Cursos:</strong> {alumnoCourses.length}
                          </span>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          onClick={() => {
                            // TODO: Ver detalle del alumno
                            alert("Funcionalidad próximamente");
                          }}
                          className="btn btn-secondary"
                          style={{ padding: "8px 16px", fontSize: "13px" }}
                        >
                          Ver Detalle
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
