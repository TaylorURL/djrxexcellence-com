const reloadKey = "dj-page-file-reload";
const retryAfter = 300;
const reloadAtMostEvery = 60_000;

// The time of the last reload is kept rather than cleared once a page loads: a
// file that stays missing is asked for after that, and would reload forever.
function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(reloadKey));
    if (Date.now() - last < reloadAtMostEvery) return false;
    sessionStorage.setItem(reloadKey, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

// Loads a split file. A dropped connection gets one retry. A file gone after a
// deploy needs the new HTML, so the page reloads once, and the promise stays
// pending meanwhile to keep the placeholder up. After that the error is thrown.
export async function loadFile(load) {
  try {
    return await load();
  } catch {
    await new Promise((resolve) => {
      setTimeout(resolve, retryAfter);
    });
  }
  try {
    return await load();
  } catch (error) {
    if (reloadOnce()) return new Promise(() => {});
    throw error;
  }
}
