import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function StudentDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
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

    loadData(token, parsedUser.id);
  }, []);

  async function loadData(token, userId) {
    try {
      // Load user's courses (enrolled)
      const coursesRes = await fetch(`${API}/api/users/${userId}/courses`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      
      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setCourses(coursesData);

        // Load all sessions from user's courses
        const allSessions = [];
        for (const course of coursesData) {
          const sessionsRes = await fetch(`${API}/api/sessions?course_id=${course.id}`, {
            headers: { "Authorization": `Bearer ${token}` }
          });
          if (sessionsRes.ok) {
            const data = await sessionsRes.json();
            const courseSessions = Array.isArray(data) ? data : (data.sessions || []);
            allSessions.push(...courseSessions.map(s => ({ ...s, course })));
          }
        }
        setSessions(allSessions);
      }
    } catch (err) {
      console.error("Error loading data:", err);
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
          <div style={{ fontSize: "20px", fontWeight: "700", color: "#333" }}>
            Mis Cursos
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <span style={{ fontSize: "14px", color: "#666" }}>
              👤 {user?.name}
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
              Tus cursos y sesiones disponibles
            </p>
          </div>

          {/* Active Sessions */}
          {sessions.length > 0 && (
            <div style={{ marginBottom: "32px" }}>
              <h2 style={{ fontSize: "24px", fontWeight: "600", marginBottom: "20px" }}>
                Sesiones Disponibles
              </h2>
              
              <div style={{ 
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
                gap: "20px"
              }}>
                {sessions.map(session => (
                  <div 
                    key={session.id}
                    className="card"
                    style={{ 
                      cursor: "pointer",
                      border: "2px solid #4CAF50",
                      background: "#E8F5E9"
                    }}
                    onClick={() => router.push(`/session/${session.id}?role=participant&user=${user.email.split('@')[0]}`)}
                  >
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
                        <p style={{ fontSize: "13px", color: "#666" }}>
                          📚 {session.course?.title}
                        </p>
                      </div>
                      <span style={{ fontSize: "32px" }}>🎯</span>
                    </div>

                    {session.agenda && (
                      <p style={{ 
                        fontSize: "14px",
                        color: "#555",
                        marginBottom: "16px",
                        whiteSpace: "pre-line"
                      }}>
                        {session.agenda.substring(0, 100)}{session.agenda.length > 100 ? "..." : ""}
                      </p>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/session/${session.id}?role=participant&user=${user.email.split('@')[0]}`);
                      }}
                      className="btn btn-success"
                      style={{ width: "100%", padding: "12px" }}
                    >
                      Ingresar a la Sesión
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Courses */}
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "600", marginBottom: "20px" }}>
            Mis Cursos ({courses.length})
            </h2>

            {courses.length === 0 ? (
              <div className="card" style={{ textAlign: "center", padding: "60px 20px" }}>
                <div style={{ fontSize: "64px", marginBottom: "16px" }}>📚</div>
                <h3 style={{ fontSize: "20px", marginBottom: "8px" }}>
                  No estás inscrito en ningún curso
                </h3>
                <p style={{ color: "#666" }}>
                  Contactá a tu profesor para que te inscriba en un curso
                </p>
              </div>
            ) : (
              <div style={{ 
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px"
              }}>
                {courses.map(course => {
                  const courseSessions = sessions.filter(s => s.course?.id === course.id);
                  
                  return (
                    <div key={course.id} className="card">
                      <h3 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "8px" }}>
                        {course.title}
                      </h3>
                      <p style={{ fontSize: "14px", color: "#666", marginBottom: "16px" }}>
                        {course.description || "Sin descripción"}
                      </p>

                      <div style={{ 
                        padding: "12px",
                        background: "#F5F5F5",
                        borderRadius: "6px",
                        fontSize: "13px",
                        color: "#666"
                      }}>
                        <div>
                          <strong>{courseSessions.length}</strong> {courseSessions.length === 1 ? "sesión" : "sesiones"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
