import { useState, useEffect } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function NewCourse() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");
    
    if (!token || !userData) {
      router.push("/admin/login");
      return;
    }

    setUser(JSON.parse(userData));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!title.trim()) {
      alert("Ingresá un título para el curso");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API}/api/courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          content,
          created_by: user?.id || ""
        })
      });

      if (!response.ok) {
        throw new Error("Error al crear curso");
      }

      const course = await response.json();
      router.push(`/admin/courses/${course.id}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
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
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button
              onClick={() => router.push("/admin/dashboard")}
              style={{
                background: "none",
                border: "none",
                fontSize: "20px",
                cursor: "pointer",
                padding: "4px"
              }}
            >
              ←
            </button>
            <div style={{ fontSize: "20px", fontWeight: "700", color: "#333" }}>
              🎓 Crear Curso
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
              
              {/* Info Card */}
              <div style={{ 
                background: "#FFF9C4",
                padding: "16px",
                borderRadius: "8px",
                marginBottom: "24px",
                fontSize: "14px",
                color: "#666"
              }}>
                <strong>💡 Importante:</strong> El contenido del curso será usado por Athena para responder preguntas de los alumnos durante las sesiones en vivo.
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
                  Título del Curso *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ej: Fundamentos de Marketing Digital"
                  required
                  disabled={loading}
                  style={{ fontSize: "16px" }}
                />
              </div>

              {/* Description */}
              <div className="card" style={{ marginBottom: "20px" }}>
                <label style={{ 
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "8px",
                  color: "#333"
                }}>
                  Descripción
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Descripción breve del curso..."
                  rows={3}
                  disabled={loading}
                  style={{ fontSize: "14px", lineHeight: "1.6" }}
                />
                <div style={{ 
                  fontSize: "12px",
                  color: "#999",
                  marginTop: "8px"
                }}>
                  Esta descripción será visible para los alumnos
                </div>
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
                    Contenido del Curso (para Athena) *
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
                  placeholder={`Agregá el contenido completo que Athena usará para responder preguntas...

Ejemplo:

MÓDULO 1: Introducción
- Concepto de marketing digital
- Diferencias con marketing tradicional
- Principales canales

MÓDULO 2: SEO
- Optimización para buscadores
- Keywords research
- Link building

(Agregá todos los módulos, conceptos clave, ejemplos, etc.)`}
                  rows={20}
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
                  Este contenido NO será visible para alumnos, solo para Athena. Incluí todo el material, conceptos, ejemplos y recursos que quieras que Athena conozca.
                </div>
              </div>

              {/* Actions */}
              <div style={{ 
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end"
              }}>
                <button
                  type="button"
                  onClick={() => router.push("/admin/dashboard")}
                  disabled={loading}
                  className="btn btn-secondary"
                  style={{ padding: "12px 24px" }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !title.trim()}
                  className={`btn ${loading || !title.trim() ? 'btn-disabled' : 'btn-success'}`}
                  style={{ padding: "12px 32px" }}
                >
                  {loading ? "Creando..." : "Crear Curso"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
