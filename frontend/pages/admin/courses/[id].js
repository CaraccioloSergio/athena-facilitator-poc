import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function CourseDetail() {
  const router = useRouter();
  const { id } = router.query;
  
  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      router.push("/admin/login");
      return;
    }

    setUser(JSON.parse(userData));
    
    if (id) {
      loadData(token);
    }
  }, [id]);

  async function loadData(token) {
    try {
      // Load course
      const courseRes = await fetch(`${API}/api/courses/${id}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (courseRes.ok) {
        const courseData = await courseRes.json();
        setCourse(courseData);
      }

      // Load students
      const studentsRes = await fetch(`${API}/api/courses/${id}/students`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (studentsRes.ok) {
        const studentsData = await studentsRes.json();
        setStudents(studentsData);
      }

      // Load sessions
      const sessionsRes = await fetch(`${API}/api/sessions?course_id=${id}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (sessionsRes.ok) {
        const sessionsData = await sessionsRes.json();
        console.log("Sessions data:", sessionsData);
        setSessions(Array.isArray(sessionsData) ? sessionsData : []);
      } else {
        console.error("Failed to load sessions:", sessionsRes.status);
        setSessions([]);
      }
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
          <div>Cargando curso...</div>
        </div>
      </div>
    );
  }

  if (!course) {
    return <div>Curso no encontrado</div>;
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
              {course.title}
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
          
          {/* Course Info */}
          <div className="card" style={{ marginBottom: "24px" }}>
            <h1 style={{ fontSize: "28px", fontWeight: "600", marginBottom: "12px" }}>
              {course.title}
            </h1>
            <p style={{ fontSize: "16px", color: "#666", marginBottom: "20px" }}>
              {course.description || "Sin descripción"}
            </p>
            
            <div style={{ display: "flex", gap: "16px" }}>
              <button
                onClick={() => router.push(`/admin/session-new?courseId=${id}`)}
                className="btn btn-success"
                style={{ padding: "12px 24px", fontSize: "15px" }}
              >
                Nueva Sesión
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
            
            {/* Students */}
            <div className="card">
              <h2 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "16px" }}>
                Alumnos Inscritos ({students.length})
              </h2>

              {/* Students list */}
              {students.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#999" }}>
                  <div style={{ fontSize: "48px", marginBottom: "12px" }}>👥</div>
                  <p>No hay alumnos inscritos</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {students.map(student => (
                    <div key={student.id} style={{ 
                      padding: "12px",
                      background: "#FAFAFA",
                      borderRadius: "6px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}>
                      <div>
                        <div style={{ fontWeight: "600", fontSize: "14px" }}>
                          {student.name}
                        </div>
                        <div style={{ fontSize: "12px", color: "#666" }}>
                          {student.email}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sessions */}
            <div className="card">
              <h2 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "16px" }}>
                Sesiones ({sessions.length})
              </h2>

              {sessions.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#999" }}>
                  <div style={{ fontSize: "48px", marginBottom: "12px" }}>●</div>
                  <p style={{ marginBottom: "16px" }}>No hay sesiones creadas</p>
                  <button
                    onClick={() => router.push(`/admin/session-new?courseId=${id}`)}
                    className="btn btn-primary"
                  >
                    Crear Primera Sesión
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {sessions.map(session => (
                    <div key={session.id} style={{ 
                      padding: "16px",
                      background: "#FAFAFA",
                      borderRadius: "6px",
                      cursor: "pointer"
                    }}
                    onClick={() => router.push(`/session/${session.id}?role=host&user=facilitador`)}
                    >
                      <div style={{ fontWeight: "600", fontSize: "15px", marginBottom: "4px" }}>
                        {session.title}
                      </div>
                      <div style={{ fontSize: "12px", color: "#666", marginBottom: "12px" }}>
                        {session.rooms?.length || 0} salas · Fase: {session.phase === "plenary" ? "Plenario" : "Breakouts"}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/session/${session.id}?role=host&user=facilitador`);
                        }}
                        className="btn btn-primary"
                        style={{ fontSize: "13px", padding: "8px 16px" }}
                      >
                        Ir a Sesión →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Content Preview (collapsed) */}
          {course.content && (
            <div className="card" style={{ marginTop: "24px" }}>
              <details>
                <summary style={{ 
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "16px",
                  padding: "8px 0",
                  userSelect: "none"
                }}>
                  Contenido para Athena (click para ver)
                </summary>
                <div style={{ 
                  marginTop: "16px",
                  padding: "16px",
                  background: "#FAFAFA",
                  borderRadius: "6px",
                  whiteSpace: "pre-wrap",
                  fontFamily: "monospace",
                  fontSize: "13px",
                  lineHeight: "1.8",
                  maxHeight: "400px",
                  overflow: "auto"
                }}>
                  {course.content}
                </div>
              </details>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
