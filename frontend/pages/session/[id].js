import { useEffect, useState } from "react";
import { useRouter } from "next/router";

const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function SessionPage() {
  const router = useRouter();
  const { id } = router.query;
  const role = (router.query.role || "participant").toString();
  const user = (router.query.user || (role === "host" ? "host-1" : "user-1")).toString();

  const [session, setSession] = useState(null);
  const [embedUrl, setEmbedUrl] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Load session
  useEffect(() => {
    if (!id) return;
    fetch(`${API}/api/sessions/${id}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setSession)
      .catch(() => alert("Error al cargar sesión"));
  }, [id]);

  // Generate token
  useEffect(() => {
    if (!session?.rooms?.length) return;
    const room = session.rooms.find(r => r.kind === "plenary") || session.rooms[0];
    
    fetch(`${API}/api/sessions/${session.id}/rooms/${room.id}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_name: user,
        user_external_id: user,
        role: role === "host" ? "moderator" : "participant"
      })
    })
      .then(r => r.json())
      .then(data => setEmbedUrl(data.link))
      .catch(err => console.error("Token error:", err));
  }, [session, user, role]);

  async function changePhase(newPhase) {
    if (!id) return;
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/sessions/${id}/phase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: newPhase })
      });
      const data = await r.json();
      setSession({ ...session, phase: data.phase });
      setMessages(m => [...m, { 
        type: "system", 
        text: `Fase cambiada a: ${newPhase === "plenary" ? "Plenario" : "Trabajo en Grupos"}`
      }]);
    } catch (err) {
      alert("Error al cambiar fase");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage() {
    if (!input.trim()) return;
    
    const userMessage = input;
    setInput("");
    
    // Add user message
    setMessages(m => [...m, { type: "user", user, text: userMessage }]);
    
    // Show loading
    setMessages(m => [...m, { type: "athena", text: "...", loading: true }]);
    
    try {
      const response = await fetch(`${API}/api/athena/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          session_id: id,
          user_role: role === "host" ? "facilitator" : "student"
        })
      });
      
      if (!response.ok) {
        throw new Error("Error al contactar a Athena");
      }
      
      const data = await response.json();
      
      // Replace loading message with actual response
      setMessages(m => {
        const filtered = m.filter(msg => !msg.loading);
        return [...filtered, { type: "athena", text: data.response }];
      });
      
    } catch (err) {
      console.error("Athena error:", err);
      setMessages(m => {
        const filtered = m.filter(msg => !msg.loading);
        return [...filtered, { 
          type: "athena", 
          text: "Lo siento, hubo un error al procesar tu mensaje. Inténtalo de nuevo." 
        }];
      });
    }
  }

  const phase = session?.phase || "plenary";
  const rooms = session?.rooms || [];

  if (!session) {
    return (
      <div style={{ 
        minHeight: "100vh", 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center",
        background: "#EEEEEE"
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
          <div style={{ fontSize: "18px", color: "#666" }}>Cargando sesión...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Header ML style */}
      <header style={{
        background: "#FFE600",
        padding: "12px 0",
        boxShadow: "0 1px 2px rgba(0,0,0,0.08)"
      }}>
        <div className="container" style={{ 
          display: "flex", 
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div style={{ 
              fontSize: "18px", 
              fontWeight: "700", 
              color: "#333"
            }}>
              Athena Facilitator
            </div>
            <button
              onClick={() => {
                const userRole = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")).role : null;
                if (userRole === "profesor" || userRole === "admin") {
                  router.push("/admin/dashboard");
                } else if (userRole === "alumno") {
                  router.push("/student/dashboard");
                } else {
                  router.push("/admin/login");
                }
              }}
              className="btn btn-secondary"
              style={{ padding: "8px 16px", fontSize: "13px" }}
            >
              ← Salir de la Sesión
            </button>
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <span className={`badge ${phase === "plenary" ? "badge-success" : "badge-warning"}`}>
              {phase === "plenary" ? "Plenario" : "Breakouts"}
            </span>
            <span style={{ fontSize: "13px", color: "#666" }}>
              {role === "host" ? "Facilitador" : "Participante"}: <strong>{user}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main style={{ background: "#EEEEEE", minHeight: "calc(100vh - 48px)" }}>
        <div className="container" style={{ paddingTop: "24px", paddingBottom: "24px" }}>
          
          {/* Session Title */}
          <div style={{ 
            background: "white",
            borderRadius: "8px",
            padding: "20px",
            marginBottom: "20px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.08)"
          }}>
            <h1 style={{ fontSize: "24px", fontWeight: "600", margin: 0, color: "#333" }}>
              {session.title}
            </h1>
          </div>

          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "1fr 380px",
            gap: "20px"
          }}>
            {/* Video */}
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ 
                background: "#333",
                color: "white",
                padding: "12px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span style={{ fontSize: "14px", fontWeight: "600" }}>
                  Videoconferencia
                </span>
                {embedUrl && (
                  <a 
                    href={embedUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: "#FFE600", fontSize: "13px", textDecoration: "none" }}
                  >
                    Abrir en nueva ventana ↗
                  </a>
                )}
              </div>

              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  allow="camera; microphone; display-capture; autoplay; fullscreen"
                  style={{ width: "100%", height: "500px", border: "none", display: "block" }}
                />
              ) : (
                <div style={{ 
                  height: 500,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#000",
                  color: "white"
                }}>
                  <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
                  <div>Generando acceso...</div>
                </div>
              )}

              <div style={{ padding: "16px", background: "#fafafa" }}>
                <div style={{ fontSize: "13px", color: "#666", marginBottom: "8px" }}>
                  <strong>Salas:</strong>
                </div>
                <div>
                  {rooms.map(r => (
                    <span key={r.id} style={{
                      display: "inline-block",
                      margin: "0 8px 8px 0",
                      padding: "4px 12px",
                      background: r.kind === "plenary" ? "#E8F5E9" : "#F3E5F5",
                      color: r.kind === "plenary" ? "#2E7D32" : "#6A1B9A",
                      borderRadius: "4px",
                      fontSize: "12px",
                      fontWeight: "500"
                    }}>
                      {r.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Athena Panel */}
            <aside style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Controls */}
              {role === "host" && (
                <div className="card">
                  <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px" }}>
                    Panel de Control
                  </h3>
                  <div style={{ display: "grid", gap: "8px" }}>
                    <button 
                      onClick={() => changePhase("breakouts")}
                      disabled={loading || phase === "breakouts"}
                      className={`btn ${phase === "breakouts" || loading ? 'btn-disabled' : 'btn-success'}`}
                      style={{ width: "100%", fontSize: "14px" }}
                    >
                      Iniciar Trabajo en Grupos
                    </button>
                    <button 
                      onClick={() => changePhase("plenary")}
                      disabled={loading || phase === "plenary"}
                      className={`btn ${phase === "plenary" || loading ? 'btn-disabled' : 'btn-primary'}`}
                      style={{ width: "100%", fontSize: "14px" }}
                    >
                      Volver a Plenario
                    </button>
                  </div>
                </div>
              )}

              {/* Chat */}
              <div className="card" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px" }}>
                  Asistente Athena
                </h3>
                
                <div style={{ 
                  flex: 1,
                  overflow: "auto",
                  background: "#fafafa",
                  border: "1px solid #e6e6e6",
                  borderRadius: "6px",
                  padding: "12px",
                  marginBottom: "12px",
                  minHeight: 200,
                  maxHeight: 300
                }}>
                  {messages.length === 0 ? (
                    <div style={{ 
                      textAlign: "center", 
                      color: "#999",
                      padding: "20px",
                      fontSize: "13px"
                    }}>
                      {role === "host" 
                        ? "Usa los controles o escribe comandos"
                        : "Pregúntale a Athena"
                      }
                    </div>
                  ) : (
                    messages.map((m, idx) => (
                      <div key={idx} style={{ 
                        marginBottom: "10px",
                        padding: "10px",
                        background: m.type === "athena" ? "#E3F2FD" : m.type === "system" ? "#E8F5E9" : "white",
                        borderRadius: "6px",
                        fontSize: "13px"
                      }}>
                        <div style={{ fontWeight: "600", marginBottom: "4px", fontSize: "12px" }}>
                          {m.type === "athena" ? "Athena" : m.type === "system" ? "Sistema" : m.user}
                        </div>
                        <div>{m.text}</div>
                      </div>
                    ))
                  )}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <input 
                    value={input} 
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={e => e.key === "Enter" && sendMessage()}
                    placeholder="Escribe tu mensaje..."
                    style={{ flex: 1 }}
                  />
                  <button 
                    onClick={sendMessage}
                    disabled={!input.trim()}
                    className={`btn ${input.trim() ? 'btn-primary' : 'btn-disabled'}`}
                    style={{ padding: "12px 20px" }}
                  >
                    Enviar
                  </button>
                </div>
              </div>

              {/* Tip */}
              <div style={{ 
                padding: "12px",
                background: "#FFF9C4",
                borderRadius: "6px",
                fontSize: "12px",
                color: "#666"
              }}>
                <strong>Info:</strong> Para probar con múltiples participantes, abrí otra pestaña con:<br/>
                <code style={{ 
                  display: "block",
                  marginTop: "6px",
                  padding: "4px 8px",
                  background: "white",
                  borderRadius: "4px",
                  fontSize: "11px",
                  wordBreak: "break-all"
                }}>
                  /session/{id}?role=participant&user=user-{Math.floor(Math.random()*100)}
                </code>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
