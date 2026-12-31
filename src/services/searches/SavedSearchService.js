import { requireClient } from "@/services/supabase/SupabaseService";
import { sameValue } from "@/utils/records/RecordUtility";

export async function fetchSavedSearches(userId) {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("saved_searches")
    .select("id, label, filters, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Returns the stored search when the same one is there already, as after a save
// whose reply was lost.
export async function createSavedSearch({ userId, label, filters }) {
  const existing = (await fetchSavedSearches(userId)).find(
    (search) => search.label === label && sameValue(search.filters, filters),
  );
  if (existing) return existing;
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("saved_searches")
    .insert({ user_id: userId, label, filters })
    .select("id, label, filters, created_at")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSavedSearch(id) {
  const supabase = await requireClient();
  const { error } = await supabase.from("saved_searches").delete().eq("id", id);
  if (error) throw error;
}
