import fs from "fs/promises";
import path from "path";
import { getEnv } from "../../src/lib/env";

export async function runTempCleanup(maxAgeHours = 24) {
  const tempDir = path.resolve(getEnv().STORAGE_PATH, "private", "temp");
  let removed = 0;
  try {
    const files = await fs.readdir(tempDir);
    const cutoff = Date.now() - maxAgeHours * 3600 * 1000;
    for (const file of files) {
      if (file === ".gitkeep") continue;
      const full = path.join(tempDir, file);
      const stat = await fs.stat(full);
      if (stat.mtimeMs < cutoff) {
        await fs.unlink(full);
        removed++;
      }
    }
  } catch {
    // Directory may not exist yet on first boot
  }
  console.log(`[CleanupWorker] Removed ${removed} expired temp files.`);
  return { removed };
}
