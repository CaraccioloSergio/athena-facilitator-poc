import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function SessionsHistory() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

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
      // Load all sessions
      const sessionsRes = await fetch(`${API}/api/sessions`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      
      if (sessionsRes.ok) {
        const data = await sessionsRes.json();
        const sessionsList = Array.isArray(data) ? data : (data.sessions || []);
        setSessions(sessionsList);
      }

      // Load courses to map session to course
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

  function getCourseForSession(session) {
    return courses.find(c => c.id === session.course_id);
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
              Historial de Sesiones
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
          
          {/* Header */}
          <div style={{ marginBottom: "24px" }}>
            <h1 style={{ fontSize: "28px", fontWeight: "600", marginBottom: "4px" }}>
              Todas las Sesiones
            </h1>
            <p style={{ fontSize: "14px", color: "#666" }}>
              {sessions.length} {sessions.length === 1 ? "sesión creada" : "sesiones creadas"}
            </p>
          </div>

          {/* Sessions List */}
          {sessions.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: "64px", marginBottom: "16px" }}>●</div>
              <h3 style={{ fontSize: "20px", marginBottom: "8px" }}>
                No hay sesiones todavía
              </h3>
              <p style={{ color: "#666", marginBottom: "24px" }}>
                Las sesiones que crees aparecerán aquí
              </p>
              <button
                onClick={() => router.push("/admin/dashboard")}
                className="btn btn-primary"
              >
                Ir al Dashboard
              </button>
            </div>
          ) : (
            <div style={{ 
              display: "grid",
              gap: "16px"
            }}>
              {sessions.map(session => {
                const course = getCourseForSession(session);
                
                return (
                  <div key={session.id} className="card">
                    <div style={{ 
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "12px"
                    }}>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "4px" }}>
                          {session.title}
                        </h3>
                        {course && (
                          <p style={{ 
                            fontSize: "13px", 
                            color: "#666",
                            marginBottom: "8px"
                          }}>
                            Curso: {course.title}
                          </p>
                        )}
                        
                        <div style={{ 
                          display: "flex",
                          gap: "16px",
                          fontSize: "13px",
                          color: "#666",
                          marginBottom: "12px"
                        }}>
                          <span>
                            <strong>Salas:</strong> {session.rooms?.length || 0}
                          </span>
                          <span>
                            <strong>Fase:</strong> {session.phase === "plenary" ? "Plenario" : "Breakouts"}
                          </span>
                          {session.starts_at && (
                            <span>
                              <strong>Inicio:</strong> {new Date(session.starts_at).toLocaleDateString('es-AR')}
                            </span>
                          )}
                        </div>

                        {session.agenda && (
                          <details style={{ fontSize: "13px", color: "#666" }}>
                            <summary style={{ 
                              cursor: "pointer",
                              fontWeight: "600",
                              marginBottom: "8px"
                            }}>
                              Ver agenda
                            </summary>
                            <div style={{ 
                              whiteSpace: "pre-line",
                              padding: "12px",
                              background: "#FAFAFA",
                              borderRadius: "6px",
                              marginTop: "8px"
                            }}>
                              {session.agenda}
                            </div>
                          </details>
                        )}
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginLeft: "16px" }}>
                        <button
                          onClick={() => router.push(`/session/${session.id}?role=host&user=facilitador`)}
                          className="btn btn-primary"
                          style={{ padding: "10px 20px", fontSize: "13px", whiteSpace: "nowrap" }}
                        >
                          Entrar a Sesión
                        </button>
                        {course && (
                          <button
                            onClick={() => router.push(`/admin/courses/${course.id}`)}
                            className="btn btn-secondary"
                            style={{ padding: "10px 20px", fontSize: "13px", whiteSpace: "nowrap" }}
                          >
                            Ver Curso
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Room badges */}
                    {session.rooms && session.rooms.length > 0 && (
                      <div style={{ 
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                        paddingTop: "12px",
                        borderTop: "1px solid #EEEEEE"
                      }}>
                        {session.rooms.map(room => (
                          <span
                            key={room.id}
                            style={{
                              padding: "4px 12px",
                              background: room.kind === "plenary" ? "#E8F5E9" : "#F3E5F5",
                              color: room.kind === "plenary" ? "#2E7D32" : "#6A1B9A",
                              borderRadius: "4px",
                              fontSize: "12px",
                              fontWeight: "500"
                            }}
                          >
                            {room.name}
                          </span>
                        ))}
                      </div>
                    )}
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
