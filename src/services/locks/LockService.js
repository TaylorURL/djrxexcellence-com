// Runs `work` while no other tab of this browser runs work under the same name.
// Without locks, or where the browser refuses them, the work still runs.
export async function withLock(name, work) {
  if (!navigator.locks) return work();
  let started = false;
  const run = () => {
    started = true;
    return work();
  };
  try {
    return await navigator.locks.request(name, run);
  } catch (error) {
    if (started) throw error;
    return work();
  }
}
