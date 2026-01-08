import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check auth
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      router.push("/admin/login");
      return;
    }

    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    // Load courses
    loadCourses(token);
  }, []);

  async function loadCourses(token) {
    try {
      console.log("Loading courses with token:", token ? "present" : "missing");
      const response = await fetch(`${API}/api/courses`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      
      console.log("Courses response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        setCourses(data);
      } else {
        console.error("Failed to load courses:", response.status);
      }
    } catch (err) {
      console.error("Error loading courses:", err);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/admin/login");
  }

  if (loading) {
    return (
      <div style={{ 
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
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
        <div className="container" style={{ 
          display: "flex", 
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div style={{ fontSize: "20px", fontWeight: "700", color: "#333" }}>
            Athena Facilitator
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <span style={{ fontSize: "14px", color: "#666" }}>
              {user?.name} ({user?.role})
            </span>
            <button 
              onClick={logout}
              className="btn btn-secondary"
              style={{ padding: "8px 16px", fontSize: "14px" }}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main style={{ minHeight: "calc(100vh - 60px)" }}>
        <div className="container" style={{ paddingTop: "32px", paddingBottom: "32px" }}>
          
          {/* Welcome */}
          <div style={{ marginBottom: "32px" }}>
            <h1 style={{ fontSize: "32px", fontWeight: "600", marginBottom: "8px" }}>
              Bienvenido, {user?.name}
            </h1>
            <p style={{ fontSize: "16px", color: "#666" }}>
              Panel de administración - Gestioná tus cursos y sesiones
            </p>
          </div>

          {/* Quick Actions */}
          <div style={{ 
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "16px",
            marginBottom: "32px"
          }}>
            <button
              onClick={() => router.push("/admin/courses/new")}
              className="card"
              style={{ 
                cursor: "pointer",
                border: "2px dashed #3483FA",
                background: "#F5F9FF",
                textAlign: "center",
                padding: "32px 20px"
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "8px" }}>+</div>
              <div style={{ fontSize: "16px", fontWeight: "600", color: "#3483FA" }}>
                Crear Curso
              </div>
            </button>

            <button
              onClick={() => router.push("/admin/users")}
              className="card"
              style={{ 
                cursor: "pointer",
                border: "2px dashed #00A650",
                background: "#F1F9F5",
                textAlign: "center",
                padding: "32px 20px"
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "8px" }}>•••</div>
              <div style={{ fontSize: "16px", fontWeight: "600", color: "#00A650" }}>
                Gestionar Alumnos
              </div>
            </button>

            <button
              onClick={() => router.push("/admin/sessions")}
              className="card"
              style={{ 
                cursor: "pointer",
                border: "2px dashed #FF6B00",
                background: "#FFF5F0",
                textAlign: "center",
                padding: "32px 20px"
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "8px" }}>●</div>
              <div style={{ fontSize: "16px", fontWeight: "600", color: "#FF6B00" }}>
                Ver Sesiones
              </div>
            </button>
          </div>

          {/* Courses List */}
          <div>
            <div style={{ 
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px"
            }}>
              <h2 style={{ fontSize: "24px", fontWeight: "600" }}>
                Mis Cursos
              </h2>
              <span className="badge badge-success">
                {courses.length} {courses.length === 1 ? "curso" : "cursos"}
              </span>
            </div>

            {courses.length === 0 ? (
              <div className="card" style={{ 
                textAlign: "center",
                padding: "60px 20px"
              }}>
                <div style={{ fontSize: "64px", marginBottom: "16px" }}>[ ]</div>
                <h3 style={{ fontSize: "20px", marginBottom: "8px" }}>
                  No hay cursos todavía
                </h3>
                <p style={{ color: "#666", marginBottom: "24px" }}>
                  Creá tu primer curso para comenzar
                </p>
                <button
                  onClick={() => router.push("/admin/courses/new")}
                  className="btn btn-primary"
                >
                  Crear Primer Curso
                </button>
              </div>
            ) : (
              <div style={{ 
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px"
              }}>
                {courses.map(course => (
                  <div 
                    key={course.id}
                    className="card"
                    style={{ cursor: "pointer" }}
                    onClick={() => router.push(`/admin/courses/${course.id}`)}
                  >
                    <div style={{ 
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "12px"
                    }}>
                      <h3 style={{ 
                        fontSize: "18px",
                        fontWeight: "600",
                        margin: 0,
                        flex: 1
                      }}>
                        {course.title}
                      </h3>
                      <span style={{ 
                        fontSize: "24px",
                        marginLeft: "12px"
                      }}>
                        ■
                      </span>
                    </div>

                    <p style={{ 
                      fontSize: "14px",
                      color: "#666",
                      marginBottom: "16px",
                      lineHeight: "1.5"
                    }}>
                      {course.description || "Sin descripción"}
                    </p>

                    <div style={{ 
                      display: "flex",
                      gap: "8px",
                      paddingTop: "12px",
                      borderTop: "1px solid #EEEEEE"
                    }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/courses/${course.id}`);
                        }}
                        className="btn btn-primary"
                        style={{ 
                          width: "100%",
                          padding: "10px 16px",
                          fontSize: "14px"
                        }}
                      >
                        Ver Curso
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
