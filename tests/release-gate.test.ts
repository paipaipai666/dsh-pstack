import { describe, expect, it } from "vite-plus/test";

import { decideGate, isRc, parseFloor, pickRc } from "../scripts/release-gate.mjs";

const upstream = { engines: { dsh: ">=0.2.3-alpha.3", node: ">=24.22.3" } };

describe("release gate", () => {
  it("reads the upstream >= range", () => {
    expect(parseFloor(">=0.2.3-alpha.3")).toBe("0.2.3-alpha.3");
    expect(() => parseFloor("^0.2.3")).toThrow(/unsupported engines range/);
  });

  it("recognizes only rc prereleases", () => {
    expect(isRc("0.2.3-rc.1")).toBe(true);
    expect(isRc("v0.2.3-rc.1")).toBe(false);
    expect(isRc("0.2.3-alpha.3")).toBe(false);
    expect(isRc("0.2.2")).toBe(false);
  });

  it("picks the highest rc that satisfies the floor", () => {
    expect(
      pickRc(["0.2.2-rc.5", "0.2.3-rc.1", "0.2.3-rc.2", "0.2.4-alpha.1"], "0.2.3-alpha.3"),
    ).toBe("0.2.3-rc.2");
    expect(pickRc(["0.2.2-rc.5", "0.2.3-alpha.3"], "0.2.3-alpha.3")).toBe(null);
  });

  it("holds when only an alpha satisfies the floor", () => {
    const gate = decideGate({
      target: "v0.6.0-rc.2",
      upstream,
      versions: ["0.2.2-rc.5", "0.2.3-alpha.1", "0.2.3-alpha.3"],
      node: "24.22.1",
    });
    expect(gate.verdict).toBe("hold");
    expect(gate.dsh).toBe(null);
    expect(gate.reason).toContain("0.2.3-alpha.3");
    expect(gate.reason).toContain("newest rc is 0.2.2-rc.5");
  });

  it("runs once a 0.2.3 rc is published", () => {
    const gate = decideGate({
      target: "v0.6.0-rc.2",
      upstream,
      versions: ["0.2.2-rc.5", "0.2.3-rc.1"],
      node: "24.22.3",
    });
    expect(gate.verdict).toBe("run");
    expect(gate.dsh).toBe("0.2.3-rc.1");
    expect(gate.warnings).toEqual([]);
  });

  it("warns about the node floor without holding", () => {
    const gate = decideGate({
      target: "v0.6.0-rc.2",
      upstream,
      versions: ["0.2.3-rc.1"],
      node: "24.15.0",
    });
    expect(gate.verdict).toBe("run");
    expect(gate.warnings.join(" ")).toContain("24.22.3");
  });

  it("holds when the upstream has no usable engines range", () => {
    const gate = decideGate({
      target: "v0.6.0-rc.2",
      upstream: { engines: { dsh: "0.2.3-rc.1" } },
      versions: ["0.2.3-rc.1"],
      node: "24.22.3",
    });
    expect(gate.verdict).toBe("hold");
    expect(gate.reason).toContain("unsupported engines range");
  });
});
