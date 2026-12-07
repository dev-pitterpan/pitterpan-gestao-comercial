import type { ShopifyClient } from "../shopify/client.ts";
export const checkoutPageSize = 25;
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
) {
  const cursors: (string | null)[] = [null];
  const seen = new Set<string>();
  let after: string | null = null;
  let total = 0;
  for (;;) {
    const response: CheckoutIndexResponse =
      await client.query<CheckoutIndexResponse>(
        `query CheckoutPageIndex($after:String,$filter:String!) { abandonedCheckouts(first:250,after:$after,query:$filter,sortKey:CREATED_AT,reverse:true) { edges { cursor } pageInfo { hasNextPage endCursor } } }`,
        { after, filter },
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
