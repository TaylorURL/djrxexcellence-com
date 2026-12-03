import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/auth/AuthContext";
import { FavoritesProvider } from "@/context/favorites/FavoritesContext";
import { CompareProvider } from "@/context/compare/CompareContext";
import { ThemeProvider } from "@/context/themes/ThemeContext";
import App from "@/App";
import "@/styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FavoritesProvider>
            <CompareProvider>
              <App />
            </CompareProvider>
          </FavoritesProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
