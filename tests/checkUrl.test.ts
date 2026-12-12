import { describe, it, expect } from "vitest";
import { statusMeaning } from "../src/tools/checkUrl.js";

describe("statusMeaning", () => {
  it("says 200 is OK", () => {
    expect(statusMeaning(200)).toContain("OK");
  });

  it("explains 502 as bad gateway", () => {
    expect(statusMeaning(502)).toContain("bad gateway");
  });

  it("explains 504 as gateway timeout", () => {
    expect(statusMeaning(504)).toContain("gateway timeout");
  });

  it("explains 404 as not found", () => {
    expect(statusMeaning(404)).toContain("not found");
  });

  it("treats an unknown 4xx code as a client error", () => {
    expect(statusMeaning(418)).toBe("client error");
  });

  it("treats an unknown 5xx code as a server error", () => {
    expect(statusMeaning(599)).toBe("server error");
  });
});
