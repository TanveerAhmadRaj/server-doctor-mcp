import { describe, it, expect } from "vitest";
import { explainExitCode } from "../src/tools/exitCode.js";

describe("explainExitCode", () => {
  it("explains success", () => {
    expect(explainExitCode(0)).toContain("success");
  });

  it("explains 137 as SIGKILL", () => {
    expect(explainExitCode(137)).toContain("SIGKILL");
  });

  it("explains 139 as SIGSEGV", () => {
    expect(explainExitCode(139)).toContain("SIGSEGV");
  });

  it("explains 127 as command not found", () => {
    expect(explainExitCode(127)).toContain("command not found");
  });
});
