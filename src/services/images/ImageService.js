import { withLock } from "@/services/locks/LockService";
import { saveGuarded } from "@/services/records/GuardedSaveService";
import { requireClient } from "@/services/supabase/SupabaseService";

const BUCKET = "listing-photos";

function safeName(name) {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "photo.jpg";
}

export async function fetchListingImages(listingId) {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("listing_images")
    .select("id, storage_path, alt_text, position")
    .eq("listing_id", listingId)
    .order("position", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// This window's changes to each listing's photo order run one after another,
// also where the browser has no locks.
const turns = new Map();

function inTurn(listingId, work) {
  const turn = (turns.get(listingId) ?? Promise.resolve())
    .catch(() => {})
    .then(() => withLock(`photo-order-${listingId}`, work));
  turns.set(listingId, turn);
  return turn;
}

async function fetchStoredOrder(supabase, listingId) {
  const { data, error } = await supabase
    .from("listing_images")
    .select("id, storage_path, alt_text, position")
    .eq("listing_id", listingId)
    .order("position", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

const isWhole = (rows) => rows.every((row, index) => row.position === index);

// Another computer can mix its order into this one, so it is read back and written
// again until whole; later tries keep the stored mix, so both settle on one.
async function arrange(supabase, listingId, ids) {
  let rows = await fetchStoredOrder(supabase, listingId);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const first = attempt < 2 ? ids : [];
    const wanted = [
      ...first.flatMap((id) => rows.filter((row) => row.id === id)),
      ...rows.filter((row) => !first.includes(row.id)),
    ];
    for (const [index, row] of wanted.entries()) {
      if (row.position === index) continue;
      const { error } = await supabase
        .from("listing_images")
        .update({ position: index })
        .eq("id", row.id);
      if (error) throw error;
    }
    rows = await fetchStoredOrder(supabase, listingId);
    if (isWhole(rows)) return rows;
  }
  throw new Error(
    "The photo order is being changed somewhere else and did not save. Reload the page to see the stored order.",
  );
}

// Returns the stored photos in order, which can be a later order than `images`.
export async function saveImageOrder(listingId, images) {
  const ids = images.map((image) => image.id);
  return inTurn(listingId, async () =>
    arrange(await requireClient(), listingId, ids),
  );
}

export async function uploadListingImage({ listingId, file }) {
  const supabase = await requireClient();
  const path = `${listingId}/${Date.now()}-${safeName(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "31536000", upsert: false });
  if (uploadError) throw uploadError;

  return inTurn(listingId, async () => {
    const before = await fetchStoredOrder(supabase, listingId);
    const position = Math.max(-1, ...before.map((row) => row.position)) + 1;
    const { data, error } = await supabase
      .from("listing_images")
      .insert({ listing_id: listingId, storage_path: path, position })
      .select("id, storage_path, alt_text, position")
      .single();
    if (error) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw error;
    }
    const after = await fetchStoredOrder(supabase, listingId);
    if (!isWhole(after)) {
      await arrange(
        supabase,
        listingId,
        after.map((row) => row.id),
      );
    }
    return data;
  });
}

export async function deleteListingImage(image) {
  const supabase = await requireClient();
  const { error } = await supabase
    .from("listing_images")
    .delete()
    .eq("id", image.id);
  if (error) throw error;
  await supabase.storage.from(BUCKET).remove([image.storage_path]);
}

// Saves only while the stored text is still `seen`, the text on screen. A
// refusal carries the stored text, so the screen can show both.
export async function saveImageAltText(id, altText, seen) {
  const supabase = await requireClient();
  try {
    return await saveGuarded({
      key: `photo-${id}`,
      changes: { alt_text: altText },
      seen,
      versionOf: (stored) => stored.alt_text,
      write: async (version) => {
        const { data, error } = await supabase
          .from("listing_images")
          .update({ alt_text: altText })
          .eq("id", id)
          .filter("alt_text", version === null ? "is" : "eq", version)
          .select("id, alt_text")
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      read: async () => {
        const { data, error } = await supabase
          .from("listing_images")
          .select("id, alt_text")
          .eq("id", id)
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      message:
        "This description changed in another window, so yours is not saved. Edit it here to save it over the stored one.",
    });
  } catch (caught) {
    if (caught.stored) caught.storedText = caught.stored.alt_text ?? "";
    throw caught;
  }
}
