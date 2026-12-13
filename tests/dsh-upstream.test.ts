import { describe, expect, it } from "vite-plus/test";

import { automergeEligible, riskOf } from "../scripts/check-dsh-upstream.mjs";

describe("dsh upstream risk", () => {
  it("names the core version delta", () => {
    expect(riskOf("0.3.0-rc.1", "0.3.0-rc.2")).toBe("patch");
    expect(riskOf("0.3.0-rc.1", "0.3.1")).toBe("patch");
    expect(riskOf("0.3.0-rc.1", "0.4.0-rc.1")).toBe("minor");
    expect(riskOf("0.4.0-rc.1", "1.0.0")).toBe("major");
  });

  it("lets patch and minor share the channel into automerge", () => {
    expect(automergeEligible("patch", "rc", "rc")).toBe(true);
    expect(automergeEligible("minor", "rc", "rc")).toBe(true);
    expect(automergeEligible("patch", "stable", "stable")).toBe(true);
  });

  it("keeps major, alpha, and channel changes out of automerge", () => {
    expect(automergeEligible("major", "rc", "rc")).toBe(false);
    expect(automergeEligible("minor", "alpha", "alpha")).toBe(false);
    expect(automergeEligible("minor", "stable", "rc")).toBe(false);
  });
});
