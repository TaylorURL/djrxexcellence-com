import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import RequireAuth from "@/components/app/RequireAuth";
import ScrollToTop from "@/components/app/ScrollToTop";
import PageFallback from "@/components/app/PageFallback";
import PageError from "@/components/app/PageError";
import { routes } from "@/constants/routes/RouteConstants";
import HomeView from "@/views/home/HomeView";

// A chunk's name carries the hash of what is in it, so it belongs to the deploy
// that wrote it and to no other. A tab left open across a release asks the next
// deploy for a file it has never heard of, and a request the connection dropped
// looks the same from here. One retry clears the second; the first needs the
// current document, which is what the boundary offers.
function page(load) {
  return lazy(() =>
    load().catch(() =>
      new Promise((resolve) => {
        setTimeout(resolve, 300);
      }).then(load),
    ),
  );
}

// Every other page is split, because a visitor reaches it from a screen that is
// already painted and pays the chunk's round trip while reading. The home page
// is the one nobody navigates to: it is the landing, so a split there costs the
// first visitor a second round trip before anything but the skeleton exists.
const pages = {
  home: HomeView,
  listings: page(() => import("@/views/listings/ListingsView")),
  listingDetail: page(() => import("@/views/listings/ListingDetailView")),
  areas: page(() => import("@/views/areas/AreasView")),
  areaDetail: page(() => import("@/views/areas/AreaDetailView")),
  compare: page(() => import("@/views/listings/CompareView")),
  about: page(() => import("@/views/company/AboutView")),
  contact: page(() => import("@/views/company/ContactView")),
  faq: page(() => import("@/views/company/FAQView")),
  privacy: page(() => import("@/views/legal/PrivacyView")),
  terms: page(() => import("@/views/legal/TermsView")),
  accessibility: page(() => import("@/views/legal/AccessibilityView")),
  fairHousing: page(() => import("@/views/legal/FairHousingView")),
  signIn: page(() => import("@/views/auth/SignInView")),
  signUp: page(() => import("@/views/auth/SignUpView")),
  saved: page(() => import("@/views/listings/SavedView")),
  account: page(() => import("@/views/account/AccountView")),
  savedSearches: page(() => import("@/views/account/SavedSearchesView")),
  questions: page(() => import("@/views/account/QuestionsView")),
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
