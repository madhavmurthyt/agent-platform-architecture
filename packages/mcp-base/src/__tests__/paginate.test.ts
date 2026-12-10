import { describe, test, expect } from "vitest";
import { paginate } from "../paginate.js";

const items = Array.from({ length: 120 }, (_, i) => `item-${i + 1}`);

describe("paginate", () => {
  test("first page returns pageSize items with a nextCursor", () => {
    const page = paginate(items, undefined, 50);
    // TODO: assert page.items has length 50
    expect(page.items).toHaveLength(50);
    // TODO: assert page.items[0] equals "item-1"
    expect(page.items[0]).toBe("item-1");
    // TODO: assert page.nextCursor is defined (truthy)
    expect(page.nextCursor).toBeTruthy();
  });

  test("second page starts where first left off", () => {
    const page1 = paginate(items, undefined, 50);
    const page2 = paginate(items, page1.nextCursor, 50);
    // TODO: assert page2.items has length 50
    expect(page2.items).toHaveLength(50);
    // TODO: assert page2.items[0] equals "item-51"
    expect(page2.items[0]).toBe("item-51"); 
  });

  test("last page has fewer items and no nextCursor", () => {
    const page1 = paginate(items, undefined, 50);
    const page2 = paginate(items, page1.nextCursor, 50);
    const page3 = paginate(items, page2.nextCursor, 50);
    // TODO: assert page3.items has length 20
    expect(page3.items).toHaveLength(20);
    // TODO: assert page3.nextCursor is undefined
    expect(page3.nextCursor).toBeUndefined();
  });

  test("invalid cursor throws an error", () => {
    // TODO: assert that paginate(items, "garbage", 50) throws
    // Hint: expect(() => paginate(...)).toThrow()
    expect(() => paginate(items, "garbage", 50)).toThrow();
  });

  test("negative cursor throws an error", () => {
    const negativeCursor = Buffer.from("-10").toString("base64");
    // TODO: assert that paginate(items, negativeCursor, 50) throws
    expect(() => paginate(items, negativeCursor, 50)).toThrow();
  });
});
