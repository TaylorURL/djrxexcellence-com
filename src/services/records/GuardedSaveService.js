import { holds } from "@/utils/records/RecordUtility";

// Changes sent for each row whose answer never came back.
const unanswered = new Map();

const covers = (sent, changes) =>
  Object.keys(changes).every((key) => key in sent);

// `write(seen)` saves only while the row is still as `seen`, and returns null
// when it isn't. A refusal of this window's own earlier save is not a clash.
export async function saveGuarded({
  key,
  changes,
  seen,
  write,
  read,
  versionOf,
  message,
}) {
  const earlier = unanswered.get(key) ?? [];
  unanswered.set(key, [...earlier, changes]);
  let saved = await write(seen);
  let stored = null;
  if (!saved) {
    stored = await read();
    if (stored && holds(stored, changes)) {
      saved = stored;
    } else if (
      stored &&
      earlier.some((sent) => covers(sent, changes) && holds(stored, sent))
    ) {
      saved = await write(versionOf(stored));
    }
  }
  unanswered.delete(key);
  if (!saved) throw Object.assign(new Error(message), { stored });
  return saved;
}
