import { useState, useEffect } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function NewSession() {
  const router = useRouter();
  const courseId = router.query.courseId;
  
  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [title, setTitle] = useState("");
  const [agenda, setAgenda] = useState("");
  const [content, setContent] = useState("");
  const [students, setStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [numBreakouts, setNumBreakouts] = useState(3);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    console.log("NewSession - courseId:", courseId);
    console.log("NewSession - token:", token ? "present" : "missing");
    
    if (!token || !userData) {
      router.push("/admin/login");
      return;
    }

    setUser(JSON.parse(userData));
    
    if (courseId) {
      loadCourseData(token);
    }
  }, [courseId]);

  async function loadCourseData(token) {
    try {
      // Load course
      const courseRes = await fetch(`${API}/api/courses/${courseId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (courseRes.ok) {
        const courseData = await courseRes.json();
        setCourse(courseData);
        
        // Pre-fill content with course content
        setContent(courseData.content || "");
      }

      // Load enrolled students
      const studentsRes = await fetch(`${API}/api/courses/${courseId}/students`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (studentsRes.ok) {
        const studentsData = await studentsRes.json();
        setStudents(studentsData);
        // Select all by default
        setSelectedStudents(studentsData.map(s => s.id));
      }
    } catch (err) {
      console.error("Error loading course data:", err);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!title.trim()) {
      alert("Ingresá un título para la sesión");
      return;
    }

    if (selectedStudents.length === 0) {
      alert("Seleccioná al menos un participante");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      
      // 1. Create session
      const sessionRes = await fetch(`${API}/api/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          course_id: courseId,
          title,
          agenda,
          content
        })
      });

      if (!sessionRes.ok) {
        throw new Error("Error al crear sesión");
      }

      const session = await sessionRes.json();
      console.log("✅ Session created:", session.id);

      // 2. Bootstrap rooms
      const breakoutNames = [];
      for (let i = 0; i < numBreakouts; i++) {
        breakoutNames.push(`Grupo ${String.fromCharCode(65 + i)}`); // A, B, C...
      }

      const roomsRes = await fetch(`${API}/api/sessions/${session.id}/rooms/bootstrap`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          breakout_names: breakoutNames,
          privacy: "private"
        })
      });

      if (!roomsRes.ok) {
        throw new Error("Error al crear salas");
      }

      const roomsData = await roomsRes.json();
      console.log("✅ Rooms created:", roomsData.rooms.length);

      // 3. Add participants
      const participantsRes = await fetch(`${API}/api/sessions/${session.id}/participants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          user_ids: selectedStudents
        })
      });

      if (!participantsRes.ok) {
        console.error("Error adding participants, continuing anyway...");
      } else {
        const participantsData = await participantsRes.json();
        console.log("✅ Participants added:", participantsData.participants_added);
      }

      // 4. Auto-assign breakouts
      const assignRes = await fetch(`${API}/api/sessions/${session.id}/assign-breakouts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });

      if (!assignRes.ok) {
        console.error("Error assigning breakouts, continuing anyway...");
      } else {
        const assignData = await assignRes.json();
        console.log("✅ Breakouts assigned:", assignData.message);
      }

      // Redirect to session
      router.push(`/session/${session.id}?role=host&user=facilitador`);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleStudent(studentId) {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  }

  if (!course) {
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
              onClick={() => router.push(`/admin/courses/${courseId}`)}
              style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", padding: "4px" }}
            >
              ←
            </button>
            <div style={{ fontSize: "20px", fontWeight: "700", color: "#333" }}>
              🎯 Nueva Sesión
            </div>
          </div>
          <span style={{ fontSize: "14px", color: "#666" }}>
            👤 {user?.name}
          </span>
        </div>
      </header>

      {/* Main */}
      <main style={{ minHeight: "calc(100vh - 60px)", background: "#EEEEEE" }}>
        <div className="container" style={{ paddingTop: "32px", paddingBottom: "32px" }}>
          
          <form onSubmit={handleSubmit}>
            <div style={{ maxWidth: "900px", margin: "0 auto" }}>
              
              {/* Course Info */}
              <div style={{ 
                background: "#E3F2FD",
                padding: "16px",
                borderRadius: "8px",
                marginBottom: "24px",
                fontSize: "14px"
              }}>
                <strong>📚 Curso:</strong> {course.title}
              </div>

              {/* Title */}
              <div className="card" style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#333"
                }}>
                  Título de la Sesión *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ej: Sesión 1 - Introducción al Marketing Digital"
                  required
                  disabled={loading}
                  style={{ fontSize: "16px" }}
                />
              </div>

              {/* Agenda */}
              <div className="card" style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#333"
                }}>
                  Agenda de la Sesión
                </label>
                <textarea
                  value={agenda}
                  onChange={e => setAgenda(e.target.value)}
                  placeholder={`¿Qué temas se van a cubrir?

Ejemplo:
- Bienvenida e introducción (10 min)
- Conceptos fundamentales (30 min)
- Trabajo en grupos (40 min)
- Puesta en común (20 min)`}
                  rows={8}
                  disabled={loading}
                  style={{ fontSize: "14px", lineHeight: "1.6" }}
                />
              </div>

              {/* Content for Athena */}
              <div className="card" style={{ marginBottom: "20px" }}>
                <div style={{ 
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px"
                }}>
                  <label style={{ 
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#333",
                    margin: 0
                  }}>
                    Contenido para Athena (opcional)
                  </label>
                  <span className="badge" style={{ 
                    background: "#E3F2FD",
                    color: "#1976D2",
                    fontSize: "11px"
                  }}>
                    🤖 IA
                  </span>
                </div>

                <textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Contenido específico para esta sesión (por defecto usa el del curso)..."
                  rows={10}
                  disabled={loading}
                  style={{ 
                    fontSize: "13px",
                    lineHeight: "1.8",
                    fontFamily: "monospace"
                  }}
                />
                <div style={{ 
                  fontSize: "12px",
                  color: "#999",
                  marginTop: "8px"
                }}>
                  Si lo dejás vacío, Athena usará el contenido del curso. Agregá contenido específico si esta sesión cubre temas particulares.
                </div>
              </div>

              {/* Breakout Rooms */}
              <div className="card" style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "12px",
                  color: "#333"
                }}>
                  Salas de Breakout
                </label>
                
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={{ fontSize: "14px" }}>Cantidad de grupos:</span>
                  <select
                    value={numBreakouts}
                    onChange={e => setNumBreakouts(parseInt(e.target.value))}
                    disabled={loading}
                    style={{ width: "100px" }}
                  >
                    {[2, 3, 4, 5, 6].map(n => (
                      <option key={n} value={n}>{n} grupos</option>
                    ))}
                  </select>
                </div>

                <div style={{ 
                  marginTop: "12px",
                  padding: "12px",
                  background: "#FFF9C4",
                  borderRadius: "6px",
                  fontSize: "13px",
                  color: "#666"
                }}>
                  💡 Se crearán: 1 sala plenaria + {numBreakouts} salas de breakout (Grupo A, B, C...)
                </div>
              </div>

              {/* Participants */}
              <div className="card" style={{ marginBottom: "24px" }}>
                <label style={{ 
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "12px",
                  color: "#333"
                }}>
                  Participantes ({selectedStudents.length} seleccionados)
                </label>

                {students.length === 0 ? (
                  <div style={{ 
                    textAlign: "center",
                    padding: "40px 20px",
                    color: "#999"
                  }}>
                    <div style={{ fontSize: "48px", marginBottom: "12px" }}>👥</div>
                    <p style={{ marginBottom: "16px" }}>No hay alumnos inscritos en este curso</p>
                    <button
                      type="button"
                      onClick={() => router.push(`/admin/courses/${courseId}`)}
                      className="btn btn-secondary"
                    >
                      Inscribir Alumnos
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {students.map(student => (
                      <label
                        key={student.id}
                        style={{ 
                          display: "flex",
                          alignItems: "center",
                          padding: "12px",
                          background: selectedStudents.includes(student.id) ? "#E8F5E9" : "#FAFAFA",
                          borderRadius: "6px",
                          cursor: "pointer",
                          border: selectedStudents.includes(student.id) ? "2px solid #4CAF50" : "2px solid transparent"
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedStudents.includes(student.id)}
                          onChange={() => toggleStudent(student.id)}
                          style={{ marginRight: "12px" }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: "600", fontSize: "14px" }}>
                            {student.name}
                          </div>
                          <div style={{ fontSize: "12px", color: "#666" }}>
                            {student.email}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div style={{ 
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end"
              }}>
                <button
                  type="button"
                  onClick={() => router.push(`/admin/courses/${courseId}`)}
                  disabled={loading}
                  className="btn btn-secondary"
                  style={{ padding: "12px 24px" }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !title.trim() || selectedStudents.length === 0}
                  className={`btn ${loading || !title.trim() || selectedStudents.length === 0 ? 'btn-disabled' : 'btn-success'}`}
                  style={{ padding: "12px 32px" }}
                >
                  {loading ? "Creando..." : "🚀 Crear Sesión + Salas"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
