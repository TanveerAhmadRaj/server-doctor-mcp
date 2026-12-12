import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { tailLog } from "../src/tools/tailLog.js";

let dir: string;

beforeAll(async () => {
  // har test run ke liye ek naya, khaali, nakli logs folder
  dir = await mkdtemp(path.join(tmpdir(), "logs-"));
  const lines = Array.from({ length: 50 }, (_, i) => `line ${i + 1}`);
  await writeFile(path.join(dir, "app.log"), lines.join("\n") + "\n");
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true }); // safai 🧹
});

describe("tailLog", () => {
  it("returns the last N lines", async () => {
    const out = await tailLog("app.log", 3, dir);
    expect(out).toBe("line 48\nline 49\nline 50");
  });

  it("refuses a path that goes outside the folder", async () => {
    const out = await tailLog("../package.json", 5, dir);
    expect(out).not.toContain('"name"'); // file ka content leak NAHI hona chahiye
    expect(out).toMatch(/Refused|Could not read/);
  });

  it("refuses an absolute path", async () => {
    const out = await tailLog("/etc/passwd", 5, dir);
    expect(out).not.toContain("root:"); // /etc/passwd ka content NAHI
    expect(out).toContain("Refused");
  });

  it("reports a missing file", async () => {
    const out = await tailLog("gayab.log", 5, dir);
    expect(out).toContain("ENOENT");
  });
});
