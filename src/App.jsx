import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import RequireAuth from "@/components/app/RequireAuth";
import ScrollToTop from "@/components/app/ScrollToTop";
import PageFallback from "@/components/app/PageFallback";
import PageError from "@/components/app/PageError";
import { routes } from "@/constants/routes/RouteConstants";
import HomeView from "@/views/home/HomeView";

// Retries a failed chunk once, for a dropped connection. A chunk gone after a
// deploy needs a reload, which PageError offers.
function page(load) {
  return lazy(() =>
    load().catch(() =>
      new Promise((resolve) => {
        setTimeout(resolve, 300);
      }).then(load),
    ),
  );
}

// Home is bundled in, not split: it is the landing page, and a split would
// cost first visitors an extra round trip.
const pages = {
  home: HomeView,
  listings: page(() => import("@/views/listings/ListingsView")),
  listingDetail: page(() => import("@/views/listings/ListingDetailView")),
  areas: page(() => import("@/views/areas/AreasView")),
  areaDetail: page(() => import("@/views/areas/AreaDetailView")),
  compare: page(() => import("@/views/listings/CompareView")),
  about: page(() => import("@/views/companies/AboutView")),
  contact: page(() => import("@/views/companies/ContactView")),
  faq: page(() => import("@/views/companies/FAQView")),
  privacy: page(() => import("@/views/legal/PrivacyView")),
  terms: page(() => import("@/views/legal/TermsView")),
  accessibility: page(() => import("@/views/legal/AccessibilityView")),
  fairHousing: page(() => import("@/views/legal/FairHousingView")),
  signIn: page(() => import("@/views/auth/SignInView")),
  signUp: page(() => import("@/views/auth/SignUpView")),
  saved: page(() => import("@/views/listings/SavedView")),
  account: page(() => import("@/views/accounts/AccountView")),
  savedSearches: page(() => import("@/views/accounts/SavedSearchesView")),
  questions: page(() => import("@/views/accounts/QuestionsView")),
  dashboard: page(() => import("@/views/admin/DashboardView")),
  adminLeads: page(() => import("@/views/admin/LeadsView")),
  adminComments: page(() => import("@/views/admin/CommentsView")),
  adminTestimonials: page(() => import("@/views/admin/TestimonialsView")),
  listingEditor: page(() => import("@/views/admin/ListingEditorView")),
  notFound: page(() => import("@/views/errors/NotFoundView")),
};

function element(route) {
  const Page = pages[route.key];
  if (!Page) throw new Error(`No page component for route "${route.key}"`);
  const view = <Page />;
  if (route.guard === "agent") {
    return <RequireAuth agentOnly>{view}</RequireAuth>;
  }
  if (route.guard === "member") return <RequireAuth>{view}</RequireAuth>;
  return view;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Layout>
        <PageError>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {routes.map((route) => (
                <Route
                  key={route.key}
                  path={route.path}
                  element={element(route)}
                />
              ))}
            </Routes>
          </Suspense>
        </PageError>
      </Layout>
    </>
  );
}
