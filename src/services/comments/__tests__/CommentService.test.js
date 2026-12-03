import { describe, expect, it } from "vitest";
import { buildThread } from "@/services/comments/CommentService";

describe("buildThread", () => {
  it("nests replies under their parent", () => {
    const thread = buildThread([
      { id: "a", parent_id: null },
      { id: "b", parent_id: "a" },
      { id: "c", parent_id: "b" },
      { id: "d", parent_id: null },
    ]);

    expect(thread.map((node) => node.id)).toEqual(["a", "d"]);
    expect(thread[0].replies[0].id).toBe("b");
    expect(thread[0].replies[0].replies[0].id).toBe("c");
    expect(thread[1].replies).toEqual([]);
  });

  it("keeps a reply whose parent is not in the set as a root", () => {
    const thread = buildThread([{ id: "orphan", parent_id: "missing" }]);
    expect(thread.map((node) => node.id)).toEqual(["orphan"]);
  });
});
