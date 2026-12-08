import type { ShopifyClient } from "../shopify/client.ts";
export const checkoutPageSize = 25;
/** Exact count first; scan only to the requested boundary, never the entire result for page 1. */
export async function checkoutPageBoundary(
  client: Pick<ShopifyClient, "query">,
  filter: string,
  requested = 1,
) {
  const deadline = Date.now() + 25_000;
  const count = await client.query<{
    abandonedCheckoutsCount: { count: number; precision: string } | null;
  }>(
    `query CheckoutCount($filter:String!) { abandonedCheckoutsCount(query:$filter,limit:null) { count precision } }`,
    { filter },
  );
  if (
    !count.abandonedCheckoutsCount ||
    count.abandonedCheckoutsCount.precision !== "EXACT"
  )
    throw new Error(
      "A contagem completa de checkouts está indisponível. Reduza o período.",
    );
  const total = count.abandonedCheckoutsCount.count;
  const pages = Math.max(1, Math.ceil(total / checkoutPageSize));
  const page = Math.max(
    1,
    Math.min(pages, Number.isSafeInteger(requested) ? requested : 1),
  );
  const forward = (page - 1) * checkoutPageSize;
  const backward = Math.max(0, total - page * checkoutPageSize);
  const reverse = forward <= backward;
  let remaining = reverse ? forward : backward;
  let after: string | null = null;
  const seen = new Set<string>();
  while (remaining > 0) {
    const timeoutMs = deadline - Date.now();
    if (timeoutMs <= 0 || seen.size >= 200)
      throw new Error("O acesso à página excedeu o limite. Reduza o período.");
    const data: CheckoutIndexResponse = await client.query(
      `query CheckoutBoundary($first:Int!,$after:String,$filter:String!,$reverse:Boolean!) { abandonedCheckouts(first:$first,after:$after,query:$filter,sortKey:CREATED_AT,reverse:$reverse) { edges { cursor } pageInfo { hasNextPage endCursor } } }`,
      { first: Math.min(250, remaining), after, filter, reverse },
      { timeoutMs },
    );
    const connection = data.abandonedCheckouts;
    const next = connection.pageInfo.endCursor;
    if (!next || seen.has(next) || !connection.edges.length)
      throw new Error(
        "Os checkouts mudaram durante a consulta. Atualize a página.",
      );
    seen.add(next);
    after = next;
    remaining -= connection.edges.length;
  }
  return {
    total,
    pages,
    page,
    after,
    reverse,
    first: reverse
      ? checkoutPageSize
      : Math.min(checkoutPageSize, total - forward) || checkoutPageSize,
  };
}
type CheckoutIndexResponse = {
  abandonedCheckouts: {
    edges: { cursor: string }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
};
/** Index only page boundaries, never customer data or every checkout payload. */
export async function checkoutPageIndex(
  client: Pick<ShopifyClient, "query">,
  filter: string,
  options: { deadlineMs?: number; maxPages?: number } = {},
) {
  const deadline = Date.now() + (options.deadlineMs ?? 25_000);
  let pagesRead = 0;
  const cursors: (string | null)[] = [null];
  const seen = new Set<string>();
  let after: string | null = null;
  let total = 0;
  for (;;) {
    if (Date.now() >= deadline || pagesRead++ >= (options.maxPages ?? 200))
      throw new Error(
        "O índice de checkouts excedeu o limite de consulta. Reduza o período e tente novamente.",
      );
    const response: CheckoutIndexResponse =
      await client.query<CheckoutIndexResponse>(
        `query CheckoutPageIndex($after:String,$filter:String!) { abandonedCheckouts(first:250,after:$after,query:$filter,sortKey:CREATED_AT,reverse:true) { edges { cursor } pageInfo { hasNextPage endCursor } } }`,
        { after, filter },
        { timeoutMs: Math.max(1, deadline - Date.now()) },
      );
    const abandonedCheckouts = response.abandonedCheckouts;
    for (const edge of abandonedCheckouts.edges) {
      total++;
      if (total % checkoutPageSize === 0) cursors.push(edge.cursor);
    }
    if (!abandonedCheckouts.pageInfo.hasNextPage) break;
    const next: string | null = abandonedCheckouts.pageInfo.endCursor;
    if (!next || seen.has(next) || !abandonedCheckouts.edges.length)
      throw new Error("A paginação de checkouts não avançou.");
    seen.add(next);
    after = next;
  }
  return {
    total,
    pages: Math.max(1, Math.ceil(total / checkoutPageSize)),
    cursors,
  };
}
