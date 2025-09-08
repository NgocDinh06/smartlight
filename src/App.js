import { useState, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Topbar from "./scenes/global/Topbar";
import Sidebar from "./scenes/global/Sidebar";
import Dashboard from "./scenes/dashboard";
import Team from "./scenes/team";
import Contacts from "./scenes/contacts";
import Bar from "./scenes/bar";
import Form from "./scenes/form";
import Line from "./scenes/line";
import Pie from "./scenes/pie";
import Geography from "./scenes/geography";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { ColorModeContext, useMode } from "./theme";
import Calendar from "./scenes/calendar/calendar";
import Login from "./scenes/login/Login";
import LightControl from "./scenes/lightcontrol/LightControl";
import ProtectedRoute from "./components/ProtectedRoute";
import History from "./scenes/history/History";
import { LightStateProvider } from "./hooks/useLightState";

function App() {
  const [theme, colorMode] = useMode();
  const location = useLocation();
  const isLoginPage = location.pathname === "/login";

  useEffect(() => {
    const defaultAdmin = {
      id: "1",
      firstName: "Admin",
      lastName: "Default",
      email: "admin@example.com",
      contact: "0943123331",
      address1: "Default Address",
      username: "admin",
      password: "admin123", // Mật khẩu mẫu (nên mã hóa trong thực tế)
      access: "admin",
    };
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    if (!users.some((user) => user.username === "admin")) {
      localStorage.setItem("users", JSON.stringify([defaultAdmin, ...users]));
    }
    if (!localStorage.getItem("currentUser")) {
      localStorage.setItem("currentUser", JSON.stringify(defaultAdmin));
    }
    console.log("App - Initialized currentUser:", JSON.parse(localStorage.getItem("currentUser"))); // Debug
  }, []);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LightStateProvider>
          <div style={{ display: "flex" }}>
            {!isLoginPage && <Sidebar />}
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Dashboard />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/team"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Team />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/contacts"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Contacts />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/form"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Form />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bar"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Bar />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pie"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Pie />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/line"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Line />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Calendar />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/geography"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <Geography />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/light-control"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <LightControl />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <div className="app">
                      <main className="content">
                        <Topbar />
                        <History />
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </LightStateProvider>
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}

export default App;