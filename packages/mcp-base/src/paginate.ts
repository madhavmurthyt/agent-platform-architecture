// paginate: cursor-based pagination for MCP tool results.
//
// MCP tools return at most N items per call. The agent uses nextCursor to get the next page.
// The cursor is an opaque base64-encoded offset — the agent can't guess or construct it.
//
// Parameters:
//   items: T[] — the full array of matching results
//   cursor: string | undefined — the cursor from a previous call (or undefined for page 1)
//   pageSize: number — max items per page (e.g. 50)
//
// Returns: { items: T[], nextCursor?: string }
//   - items: the slice of results for this page
//   - nextCursor: base64-encoded offset for the next page, or undefined if this is the last page
//
// How the cursor works:
//   - Decode the cursor from base64 to get the numeric offset (or start at 0 if no cursor)
//   - Slice the items array from offset to offset + pageSize
//   - If there are more items after this slice, encode (offset + pageSize) as base64 for nextCursor
//   - If not, omit nextCursor (this is the last page)
//
// Use Buffer.from(cursor, "base64").toString() to decode,
//     Buffer.from(String(offset)).toString("base64") to encode.
//
// TODO: implement paginate<T>(items, cursor, pageSize) -> { items: T[], nextCursor?: string }


export function paginate<T>(
  items: T[],
  cursor: string | undefined,
  pageSize: number,
): { items: T[]; nextCursor?: string } {
  // TODO: decode cursor to get offset (default 0)
  let offset;
  if(cursor) {
    offset = parseInt(Buffer.from(cursor, "base64").toString(), 10);
    if (isNaN(offset) || offset < 0) {
      throw(new Error(`Invalid cursor: ${cursor}`));
    }
  } else {
    offset = 0;
  }
  // TODO: slice items from offset to offset + pageSize
  const slicedItems = items.slice(offset, offset + pageSize);

  // TODO: if more items remain, encode next offset as base64 nextCursor
  let nextCursor;
  if (offset + pageSize < items.length) {
    nextCursor = Buffer.from(String(offset + pageSize)).toString("base64");
  } else {
    nextCursor = undefined;
  }
  // TODO: return { items: slicedItems, nextCursor }

  return { items: slicedItems, nextCursor };
}
