import { describe, expect, test } from "bun:test";
import { approvedCompletionPatch, completionNeedsApproval } from "../src/lib/completionApproval";

describe("completion amount approval", () => {
  test("Užbaigti requires approval but other stages do not", () => {
    expect(completionNeedsApproval("completed")).toBe(true);
    expect(completionNeedsApproval("contacted")).toBe(false);
  });
  test("cannot complete without explicit approval", () => {
    expect(() => approvedCompletionPatch("5000", false)).toThrow();
  });
  test("can approve the existing amount without changing it", () => {
    expect(approvedCompletionPatch("5000", true)).toEqual({ status: "completed", amount: "5000" });
  });
  test("saves the changed amount together with completion", () => {
    expect(approvedCompletionPatch("7200", true)).toEqual({ status: "completed", amount: "7200" });
  });
  test("an absent amount must be entered before approval", () => {
    expect(() => approvedCompletionPatch(" ", true)).toThrow();
  });
});