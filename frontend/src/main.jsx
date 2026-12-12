import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import Dashboard from "./components/Dashboard.jsx";
import "./style.css";

const isDashboard = window.location.pathname.replace(/\/$/, "") === "/dashboard";
if (isDashboard) document.body.classList.add("dashboard-page");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isDashboard ? <Dashboard /> : <App />}
  </React.StrictMode>
);
