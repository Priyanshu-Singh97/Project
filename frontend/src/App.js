// import React, { useState } from "react";

// export default function Login({ onLoginSuccess }) {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [message, setMessage] = useState("");

//   const handleLogin = async () => {
//     try {
//       const formData = new URLSearchParams();
//       formData.append("username", email);
//       formData.append("password", password);

//       const res = await fetch("http://localhost:8000/token", {
//         method: "POST",
//         headers: { "Content-Type": "application/x-www-form-urlencoded" },
//         body: formData.toString(),
//       });
//       const data = await res.json();

//       if (!res.ok) {
//         setMessage(data.detail || "Login failed");
//         return;
//       }

//       // Store token and notify parent
//       localStorage.setItem("access_token", data.access_token);
//       setMessage("Login successful!");
//       onLoginSuccess();
//     } catch (err) {
//       setMessage("Failed to connect to server");
//     }
//   };

//   return (
//     <div style={{ margin: 20 }}>
//       <h2>Login</h2>
//       <input
//         placeholder="Email"
//         type="email"
//         value={email}
//         onChange={(e) => setEmail(e.target.value)}
//         style={{ marginBottom: 10 }}
//       />
//       <br />
//       <input
//         placeholder="Password"
//         type="password"
//         value={password}
//         onChange={(e) => setPassword(e.target.value)}
//         style={{ marginBottom: 10 }}
//       />
//       <br />
//       <button onClick={handleLogin}>Login</button>
//       <p>{message}</p>
//     </div>
//   );
// }


// // App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthProvider";
import Login from "./Login";
import Register from "./Register";
import Welcome from "./Welcome";
import ProtectedRoute from "./ProtectedRoute";
import LandingPage from "./LandingPage";
import VerifyNotice from "./VerifyNotice";
import VerifyEmail from "./VerifyEmail";
import VerifyLanding from "./VerifyLanding";
import InterviewAvatar from "./Interview";
import AvatarTester from './AvatarTester';
import InterviewReport from './InterviewReport';


export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

function AppRoutes() {
  const { token } = useAuth(); // replaces isLoggedIn
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={token ? <Navigate to="/welcome" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={token ? <Navigate to="/welcome" replace /> : <Register />}
      />
      <Route
        path="/interview"
        element={
          <ProtectedRoute>
            <InterviewAvatar/>
          </ProtectedRoute>
        }
      />

      <Route
        path="/welcome"
        element={
          <ProtectedRoute>
            <Welcome />
          </ProtectedRoute>
        }
      />
      <Route path="/verify-notice" element={<VerifyNotice />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/verify-landing" element={<VerifyLanding />} />
      <Route
        path="/interview-report"
        element={
          <ProtectedRoute>
            <InterviewReport />
          </ProtectedRoute>
        }
      />
      <Route path="/avatar-test" element={<AvatarTester />} />
      <Route
        path="*"
        element={<h2 style={{ margin: 20 }}>404: Page Not Found</h2>}
      />
    </Routes>
  );
}
