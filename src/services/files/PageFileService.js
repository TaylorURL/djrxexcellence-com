const reloadKey = "dj-page-file-reload";
const retryAfter = 300;
const reloadAtMostEvery = 60_000;

const typedFields = new Set();
window.addEventListener(
  "input",
  (event) => typedFields.add(event.target),
  true,
);

// A reload would lose what is in these fields.
function typing() {
  return [...typedFields].some((field) => field.isConnected && field.value);
}

// The time of the last reload is kept rather than cleared once a page loads: a
// file that stays missing is asked for after that, and would reload forever.
function reloadOnce() {
  if (typing()) return false;
  try {
    const last = Number(sessionStorage.getItem(reloadKey));
    if (Date.now() - last < reloadAtMostEvery) return false;
    const mark = String(Date.now());
    sessionStorage.setItem(reloadKey, mark);
    // A mark that did not stick would let every load reload again.
    if (sessionStorage.getItem(reloadKey) !== mark) return false;
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

// Retries once, then throws, for a file wanted by a form that must stay.
export async function loadAgain(load) {
  try {
    return await load();
  } catch {
    await new Promise((resolve) => {
      setTimeout(resolve, retryAfter);
    });
  }
  return load();
}

// Loads as `loadAgain` does, then reloads once for a file gone after a deploy.
// The promise stays pending through the reload to hold the placeholder.
export async function loadFile(load) {
  try {
    return await loadAgain(load);
  } catch (error) {
    if (reloadOnce()) return new Promise(() => {});
    throw error;
  }
}
