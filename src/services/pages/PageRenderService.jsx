import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import { AuthProvider } from "@/context/auth/AuthContext";
import { FavoritesProvider } from "@/context/favorites/FavoritesContext";
import { CompareProvider } from "@/context/compare/CompareContext";
import { ThemeProvider } from "@/context/themes/ThemeContext";
import App from "@/App";

export { areas } from "@/constants/areas/AreaConstants";
export { routeMeta } from "@/constants/routes/RouteMetaConstants";
export { areaMetaFor, listingMetaFor } from "@/utils/routes/RouteMetaUtility";

// One page's HTML at build time. Called only by scripts/PrerenderService.js.
export async function renderPage(path) {
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={path}>
        <ThemeProvider>
          <AuthProvider>
            <FavoritesProvider>
              <CompareProvider>
                <App />
              </CompareProvider>
            </FavoritesProvider>
          </AuthProvider>
        </ThemeProvider>
      </StaticRouter>
    </StrictMode>,
    {
      // Keeps the page in place. React otherwise moves large parts into a
      // hidden block that only a script puts back.
      progressiveChunkSize: Infinity,
      onError(error) {
        throw error;
      },
    },
  );
  const html = await new Response(prelude).text();
  // The head already preloads what the first screen needs.
  return html.replace(/<link rel="preload"[^>]*>/g, "");
}
