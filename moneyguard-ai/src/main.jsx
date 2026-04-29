import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import MoneyGuardAI from "./MoneyGuardAI.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MoneyGuardAI />
  </React.StrictMode>
);
