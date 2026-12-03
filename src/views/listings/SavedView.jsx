import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/auth/useAuth";
import { useFavorites } from "@/hooks/favorites/useFavorites";
import { fetchFavoriteListings } from "@/services/favorites/FavoriteService";
import ListingCard from "@/components/listings/ListingCard";
import PageFallback from "@/components/app/PageFallback";
import AccountShell from "@/components/accounts/AccountShell";
import CompareTray from "@/components/listings/CompareTray";
import Button from "@/components/ui/Button";

export default function SavedView() {
  const { user } = useAuth();
  const { ids } = useFavorites();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFavoriteListings(user.id)
      .then(setListings)
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [user.id]);

  const shown = listings.filter((listing) => ids.has(listing.id));

  return (
    <AccountShell title="Saved Homes">
      {loading ? <PageFallback /> : null}

      {!loading && shown.length === 0 ? (
        <div className="rounded-2xl border border-surface-line bg-surface-raised p-8">
          <p className="text-ink-muted">
            Nothing saved yet. The heart on any listing keeps it here.
          </p>
          <Button to="/listings" className="mt-5">
            Browse Listings
          </Button>
        </div>
      ) : null}

      {!loading && shown.length > 0 ? (
        <>
          <p className="mb-6 text-sm text-ink-muted">
            {shown.length} {shown.length === 1 ? "home" : "homes"} saved
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      ) : null}

      <CompareTray />
    </AccountShell>
  );
}
