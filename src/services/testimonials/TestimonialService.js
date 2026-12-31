import { saveGuarded } from "@/services/records/GuardedSaveService";
import { requireClient, selectFrom } from "@/services/supabase/SupabaseService";

const SELECT = `
  id, author_name, author_location, transaction_kind, quote, rating,
  is_published, position, created_at
`.replace(/\s+/g, "");

const AGENT_SELECT = `${SELECT},updated_at`;

export async function fetchPublishedTestimonials(limit) {
  const { rows } = await selectFrom("testimonials", [
    ["select", SELECT],
    ["is_published", "eq.true"],
    ["order", "position.asc,created_at.desc"],
    ...(limit ? [["limit", String(limit)]] : []),
  ]);
  return rows;
}

export async function fetchAllTestimonials() {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select(AGENT_SELECT)
    .order("position", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createTestimonial(testimonial) {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("testimonials")
    .insert(testimonial)
    .select(AGENT_SELECT)
    .single();
  if (error) throw error;
  return data;
}

// Saves only while the row still carries `seenAt`, the `updated_at` this window
// last read; otherwise it throws and the other window's save stands.
export async function updateTestimonial(id, changes, seenAt) {
  const supabase = await requireClient();
  return saveGuarded({
    key: `testimonial-${id}`,
    changes: changes,
    seen: seenAt,
    versionOf: (stored) => stored.updated_at,
    write: async (version) => {
      const { data, error } = await supabase
        .from("testimonials")
        .update(changes)
        .eq("id", id)
        .eq("updated_at", version)
        .select(AGENT_SELECT)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    read: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select(AGENT_SELECT)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    message:
      "This testimonial changed in another window, so this save stopped. Copy anything you typed before you reload the page to see the stored version.",
  });
}

export async function deleteTestimonial(id) {
  const supabase = await requireClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) throw error;
}
