import { describe, expect, test } from "bun:test";
import { clientWorkState } from "../src/lib/clientWorkQueue";

const now = new Date("2026-12-24T10:00:00Z");
const client = { id: "a", status: "new", created_at: "2026-12-20T10:00:00Z", updated_at: "2026-12-20T10:00:00Z", assigned_to: "Paulina" };
const reminder = { submission_id: "a", call_date: "2026-12-24", call_time: "11:30:00", completed: false, notes: "[Aivaras] Perskambinti", assigned_operator: "Aivaras" };
describe("client work queue", () => {
  test("includes a colleague's handoff reminder in the recipient's queue", () => {
    expect(clientWorkState(client, [reminder], [], "Aivaras", now).mine).toBe(true);
    expect(clientWorkState(client, [], [], "Aivaras", now).mine).toBe(false);
  });
  test("prioritizes an overdue reminder using Lithuanian local time", () => {
    expect(clientWorkState(client, [reminder], [], "Aivaras", now).priority).toBe(0);
    expect(clientWorkState(client, [{ ...reminder, call_time: "13:00:00" }], [], "Aivaras", now).priority).toBe(1);
  });
  test("flags clients without activity for three days and clears after a comment", () => {
    expect(clientWorkState(client, [], [], "Paulina", now).stale).toBe(true);
    expect(clientWorkState(client, [], ["2026-12-24T09:00:00Z"], "Paulina", now).stale).toBe(false);
  });
  test("excludes finished clients from reminders and work queues", () => {
    expect(clientWorkState({ ...client, status: "completed" }, [reminder], [], "Paulina", now)).toEqual({ mine: false, overdue: false, dueToday: false, stale: false, priority: 4 });
  });
  test("ignores completed reminders and reminders belonging to other clients", () => {
    expect(clientWorkState(client, [{ ...reminder, completed: true }, { ...reminder, submission_id: "b" }], [], "Aivaras", now).overdue).toBe(false);
  });
});