import { describe, expect, it } from "vite-plus/test";

import type { GateVerdict } from "../scripts/release-gate.mjs";
import {
  defaultAssignee,
  normalizeVersion,
  planSync,
  releaseTrackingDisabled,
  renderIssueBody,
} from "../scripts/release-sync-issue.mjs";

const runGate: GateVerdict = {
  verdict: "run",
  target: "v0.6.0-rc.2",
  dsh: "0.2.3-rc.1",
  floor: "0.2.3-alpha.3",
  warnings: [],
  reason: "rc 0.2.3-rc.1 satisfies 0.2.3-alpha.3",
};

const holdGate: GateVerdict = {
  verdict: "hold",
  target: "v0.6.0-rc.2",
  dsh: null,
  floor: "0.2.3-alpha.3",
  warnings: [],
  reason: "no rc release of @deepseek-ai/dsh satisfies 0.2.3-alpha.3; newest rc is 0.2.2-rc.5",
};

const existing = {
  number: 19,
  title: "Upstream release: v0.6.0-rc.1",
  body: "old",
  labels: ["release-held"],
};

describe("release sync issue", () => {
  it("normalizes the tag prefix", () => {
    expect(normalizeVersion("v0.6.0-rc.2")).toBe("0.6.0-rc.2");
    expect(normalizeVersion(undefined)).toBe("");
  });

  it("writes the run body with worker metadata", () => {
    const body = renderIssueBody({ target: "v0.6.0-rc.2", forkVersion: "0.5.7", gate: runGate });
    expect(body).toContain("Done means");
    expect(body).toContain("Risk: major");
    const match = body.match(/<!-- dsh-task (\{.*?\}) -->/);
    expect(match).not.toBe(null);
    const metadata = JSON.parse(match?.[1] ?? "{}");
    expect(metadata).toEqual({
      class: "upstream-release",
      current: "0.5.7",
      latest: "v0.6.0-rc.2",
    });
  });

  it("writes the hold body without a worker run", () => {
    const body = renderIssueBody({ target: "v0.6.0-rc.2", forkVersion: "0.5.7", gate: holdGate });
    expect(body).toContain("held");
    expect(body).toContain("newest rc is 0.2.2-rc.5");
    expect(body).toContain("upstream-release");
  });

  it("creates a held issue when the gate says hold", () => {
    const plan = planSync({
      target: "v0.6.0-rc.2",
      gate: holdGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing: null,
    });
    expect(plan.action).toBe("create");
    expect(plan.labels).toEqual(["release-held"]);
    expect(plan.removeLabels).toEqual(["upstream-release"]);
  });

  it("creates a routable issue when the gate says run", () => {
    const plan = planSync({
      target: "v0.6.0-rc.2",
      gate: runGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing: null,
    });
    expect(plan.action).toBe("create");
    expect(plan.labels).toEqual(["upstream-release", "risk:major"]);
    expect(plan.removeLabels).toEqual(["release-held"]);
  });

  it("closes the issue once the base stamp records the release", () => {
    expect(
      planSync({
        target: "v0.6.0-rc.2",
        gate: runGate,
        forkVersion: "0.5.7",
        stamp: { release: "v0.6.0-rc.2" },
        existing,
      }).action,
    ).toBe("close");
    expect(
      planSync({
        target: "v0.6.0-rc.2",
        gate: runGate,
        forkVersion: "0.5.7",
        stamp: { release: "0.6.0-rc.2" },
        existing: null,
      }).action,
    ).toBe("noop");
  });

  it("disables release tracking when the base sets follow to false", () => {
    expect(releaseTrackingDisabled({ release: "v0.3.1", follow: false })).toBe(true);
    expect(releaseTrackingDisabled({ release: "v0.3.1" })).toBe(false);
    expect(releaseTrackingDisabled(null)).toBe(false);
  });

  it("refreshes the open issue in place and explains a target move", () => {
    const plan = planSync({
      target: "v0.6.0-rc.2",
      gate: holdGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing,
    });
    expect(plan.action).toBe("update");
    expect(plan.number).toBe(19);
    expect(plan.title).toBe("Upstream release: v0.6.0-rc.2");
    expect(plan.comment).toContain("v0.6.0-rc.1");
    expect(plan.comment).toContain("v0.6.0-rc.2");
  });

  it("stays quiet when the target did not move", () => {
    const plan = planSync({
      target: "v0.6.0-rc.1",
      gate: holdGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing,
    });
    expect(plan.action).toBe("update");
    expect(plan.comment).toBe(null);
  });

  it("clears terminal labels so a failed run is retried", () => {
    const plan = planSync({
      target: "v0.6.0-rc.2",
      gate: runGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing: { ...existing, labels: ["auto-sync-failed"] },
    });
    expect(plan.action).toBe("update");
    expect(plan.removeLabels).toContain("auto-sync-failed");
  });

  it("leaves a running task alone", () => {
    const plan = planSync({
      target: "v0.6.0-rc.2",
      gate: runGate,
      forkVersion: "0.5.7",
      stamp: { release: "v0.3.1" },
      existing: { ...existing, labels: ["auto-sync-running"] },
    });
    expect(plan).toEqual({ action: "noop", reason: "#19 is running; leaving its task alone" });
  });

  it("assigns the issue from the repository name, not the api user", () => {
    expect(defaultAssignee("paipaipai666/dsh-pstack")).toBe("paipaipai666");
    expect(defaultAssignee("solo")).toBe("solo");
  });
});
