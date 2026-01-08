import { useEffect } from "react";
import { useRouter } from "next/router";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const userData = localStorage.getItem("user");
    
    if (userData) {
      const user = JSON.parse(userData);
      // Redirect to appropriate dashboard based on role
      if (user.role === "profesor" || user.role === "admin") {
        router.replace("/admin/dashboard");
      } else if (user.role === "alumno") {
        router.replace("/student/dashboard");
      } else {
        router.replace("/admin/login");
      }
    } else {
      // No user logged in, go to login
      router.replace("/admin/login");
    }
  }, []);

  return (
    <div style={{ 
      minHeight: "100vh", 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center" 
    }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
        <div>Redirigiendo...</div>
      </div>
    </div>
  );
}
