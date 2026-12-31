import { saveGuarded } from "@/services/records/GuardedSaveService";
import { requireClient } from "@/services/supabase/SupabaseService";

export async function submitLead(lead) {
  const supabase = await requireClient();
  const { error } = await supabase.from("leads").insert(lead);
  if (error) throw error;
}

export async function fetchLeads() {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*, listings ( title, slug, street_address )")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function setLeadHandled(id, handled) {
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("leads")
    .update({
      is_handled: handled,
      handled_at: handled ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("*, listings ( title, slug, street_address )")
    .single();
  if (error) throw error;
  return data;
}

// The notes are read and compared just before the write, because a lead has no
// version column and a filter would put the notes in the request address.
export async function saveLeadNotes(id, notes, seen) {
  const supabase = await requireClient();
  const read = async () => {
    const { data, error } = await supabase
      .from("leads")
      .select("id, agent_notes")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  };
  try {
    return await saveGuarded({
      key: `lead-${id}`,
      changes: { agent_notes: notes },
      seen,
      versionOf: (stored) => stored.agent_notes,
      write: async (version) => {
        const stored = await read();
        if ((stored?.agent_notes ?? "") !== (version ?? "")) return null;
        const { data, error } = await supabase
          .from("leads")
          .update({ agent_notes: notes })
          .eq("id", id)
          .select("id, agent_notes")
          .maybeSingle();
        if (error) throw error;
        return data;
      },
      read,
      message:
        "These notes changed in another window, so yours are not saved. Edit them here to save them over the stored ones.",
    });
  } catch (caught) {
    if (caught.stored) caught.storedText = caught.stored.agent_notes ?? "";
    throw caught;
  }
}
