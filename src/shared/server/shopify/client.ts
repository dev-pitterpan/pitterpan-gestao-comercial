import { z } from "zod";
/** Only positively identified reads may be retried after an ambiguous response. */
export function retryableShopifyRead(document: string) {
  return /^(?:\s|#[^\n]*(?:\n|$))*(?:query\b|\{)/.test(document);
}
export class ShopifyMutationOutcomeError extends Error {
  constructor() {
    super(
      "A resposta da operação Shopify não foi confirmada. Confira o resultado antes de repetir.",
    );
    this.name = "ShopifyMutationOutcomeError";
  }
}
/** Preserves diagnostic codes, never upstream messages, tokens or response bodies. */
export class ShopifyGraphQLError extends Error {
  readonly accessDenied: boolean;
  constructor(codes: (string | undefined)[]) {
    super(
      "Erro GraphQL Shopify. Confira os campos da versão e as permissões do aplicativo.",
    );
    this.name = "ShopifyGraphQLError";
    this.accessDenied = codes.includes("ACCESS_DENIED");
  }
}
const configSchema = z.object({
  SHOPIFY_STORE_DOMAIN: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/),
  SHOPIFY_API_VERSION: z
    .string()
    .regex(/^20\d{2}-(01|04|07|10)$/)
    .default("2026-07"),
  SHOPIFY_ADMIN_ACCESS_TOKEN: z.string().optional(),
  SHOPIFY_CLIENT_ID: z.string().optional(),
  SHOPIFY_CLIENT_SECRET: z.string().optional(),
});
export const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
/** Token não sai do processo servidor. Não inclui resposta/credencial em mensagens de erro. */
export class ShopifyClient {
  private config: z.infer<typeof configSchema>;
  constructor(environment: Record<string, string | undefined> = process.env) {
    this.config = configSchema.parse(environment);
  }
  private token = "";
  private expires = 0;
  get domain() {
    return this.config.SHOPIFY_STORE_DOMAIN;
  }
  private async accessToken(signal: AbortSignal) {
    if (this.config.SHOPIFY_ADMIN_ACCESS_TOKEN)
      return this.config.SHOPIFY_ADMIN_ACCESS_TOKEN;
    if (this.token && this.expires > Date.now() + 60000) return this.token;
    if (!this.config.SHOPIFY_CLIENT_ID || !this.config.SHOPIFY_CLIENT_SECRET)
      throw new Error(
        "Configure um token Admin ou as credenciais do app Shopify.",
      );
    const response = await fetch(
      `https://${this.domain}/admin/oauth/access_token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: this.config.SHOPIFY_CLIENT_ID,
          client_secret: this.config.SHOPIFY_CLIENT_SECRET,
        }),
        signal,
      },
    );
    if (!response.ok)
      throw new Error(`Autenticação Shopify recusada (${response.status}).`);
    const result = z
      .object({
        access_token: z.string().min(1),
        expires_in: z.number().positive(),
      })
      .parse(await response.json());
    this.token = result.access_token;
    this.expires = Date.now() + result.expires_in * 1000;
    return this.token;
  }
  async abandonedCheckoutShipping(id: string) {
    return (await this.abandonedCheckoutShippingBatch([id])).get(id) ?? null;
  }
  async abandonedCheckoutShippingBatch(ids: string[]): Promise<
    Map<
      string,
      {
        currency: string;
        lines: { title?: string | null; code?: string | null; price: string }[];
      }
    >
  > {
    if (ids.length > 100 || ids.some((id) => !/^[1-9]\d{0,19}$/.test(id)))
      throw new Error("Identificadores de checkout inválidos.");
    const sorted = ids.map(BigInt).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (!sorted.length) return new Map();
    const signal = AbortSignal.timeout(15000);
    const url = new URL(
      `https://${this.domain}/admin/api/${this.config.SHOPIFY_API_VERSION}/checkouts.json`,
    );
    url.search = new URLSearchParams({
      since_id: (sorted[0] - 1n).toString(),
      limit: ids.length === 1 ? "1" : "250",
      status: "any",
      fields: "id,currency,shipping_lines",
    }).toString();
    const line = z.object({
      title: z.string().nullish(),
      code: z.string().nullish(),
      price: z.string().regex(/^\d+(?:\.\d+)?$/),
    });
    const schema = z.object({
      checkouts: z.array(
        z.object({
          id: z.union([z.string(), z.number().int().safe()]),
          currency: z.string().regex(/^[A-Z]{3}$/),
          shipping_lines: z.union([line, z.array(line)]).nullish(),
        }),
      ),
    });
    const wanted = new Set(ids);
    const found = new Map<
      string,
      { currency: string; lines: z.infer<typeof line>[] }
    >();
    const seen = new Set<string>();
    let next: URL | null = url;
    const token = await this.accessToken(signal);
    // Shared deadline and page budget. Unresolved IDs remain unavailable, never zero.
    for (let page = 0; next && page < 40; page++) {
      if (seen.has(next.href)) break;
      seen.add(next.href);
      const response = await fetch(next, {
        headers: { "X-Shopify-Access-Token": token },
        cache: "no-store",
        redirect: "error",
        signal,
      });
      if (!response.ok) break;
      const result = schema.safeParse(await response.json());
      if (!result.success) break;
      for (const row of result.data.checkouts) {
        if (!wanted.has(String(row.id))) continue;
        const lines = row.shipping_lines ?? [];
        found.set(String(row.id), {
          currency: row.currency,
          lines: Array.isArray(lines) ? lines : [lines],
        });
      }
      if (found.size === wanted.size) break;
      const match = /<([^>]+)>;\s*rel="next"/.exec(
        response.headers.get("link") || "",
      );
      next = null;
      if (match) {
        const candidate = new URL(match[1], url);
        if (
          candidate.origin === url.origin &&
          candidate.pathname === url.pathname &&
          !candidate.username &&
          !candidate.password
        )
          next = candidate;
      }
    }
    return found;
  }
  async query<T>(
    query: string,
    variables: Record<string, unknown> = {},
    options: { timeoutMs?: number } = {},
  ): Promise<T> {
    const canRetry = retryableShopifyRead(query);
    const deadline = Date.now() + Math.max(1, options.timeoutMs ?? 20_000);
    const remaining = () => {
      const left = deadline - Date.now();
      if (left <= 0)
        throw new Error(
          "A consulta Shopify demorou além do esperado. Tente novamente.",
        );
      return left;
    };
    const pause = async (ms: number) => {
      if (ms >= remaining())
        throw new Error(
          "A Shopify está ocupada. Tente novamente em instantes.",
        );
      await delay(ms);
    };
    for (let attempt = 0; attempt < 3; attempt++) {
      let response: Response;
      try {
        response = await fetch(
          `https://${this.domain}/admin/api/${this.config.SHOPIFY_API_VERSION}/graphql.json`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Shopify-Access-Token": await this.accessToken(
                AbortSignal.timeout(remaining()),
              ),
            },
            body: JSON.stringify({ query, variables }),
            cache: "no-store",
            redirect: "error",
            signal: AbortSignal.timeout(remaining()),
          },
        );
      } catch {
        if (!canRetry) throw new ShopifyMutationOutcomeError();
        if (attempt === 2)
          throw new Error(
            "Não foi possível conectar à Shopify. Tente novamente em instantes.",
          );
        await pause(1000 * 2 ** attempt);
        continue;
      }
      if (response.status === 429 || response.status >= 500) {
        if (!canRetry) throw new ShopifyMutationOutcomeError();
        await pause(
          Math.min(
            30000,
            Math.max(
              Number(response.headers.get("retry-after")) * 1000 || 0,
              1000 * 2 ** attempt,
            ),
          ),
        );
        continue;
      }
      if (!response.ok)
        throw new Error(
          `Shopify respondeu HTTP ${response.status}. Confira domínio, token e permissões.`,
        );
      const payload = (await response.json()) as {
        data?: T;
        errors?: { extensions?: { code?: string } }[];
        extensions?: {
          cost?: {
            requestedQueryCost?: number;
            throttleStatus?: {
              currentlyAvailable: number;
              restoreRate: number;
            };
          };
        };
      };
      if (payload.errors?.length) {
        if (
          payload.errors.every(
            (error) => error.extensions?.code === "THROTTLED",
          )
        ) {
          if (!canRetry) throw new ShopifyMutationOutcomeError();
          const cost = payload.extensions?.cost;
          const status = cost?.throttleStatus;
          await pause(
            status
              ? Math.min(
                  30000,
                  Math.max(
                    1000,
                    (((cost?.requestedQueryCost || 50) -
                      status.currentlyAvailable) /
                      Math.max(1, status.restoreRate)) *
                      1000,
                  ),
                )
              : 1000 * 2 ** attempt,
          );
          continue;
        }
        throw new ShopifyGraphQLError(
          payload.errors.map((error) => error.extensions?.code),
        );
      }
      if (!payload.data) throw new Error("Resposta Shopify sem dados.");
      // Retorna dados completos já recebidos; o próximo pedido respeita THROTTLED.
      const cost = payload.extensions?.cost;
      const budget = cost?.throttleStatus;
      if (
        budget &&
        budget.currentlyAvailable < (cost?.requestedQueryCost || 100)
      ) {
        await delay(
          Math.min(
            Math.max(0, deadline - Date.now()),
            5000,
            Math.max(
              0,
              (((cost?.requestedQueryCost || 100) - budget.currentlyAvailable) /
                Math.max(1, budget.restoreRate)) *
                1000,
            ),
          ),
        );
      }
      return payload.data;
    }
    throw new Error(
      "A Shopify está temporariamente indisponível ou limitando as consultas. Tente novamente em instantes.",
    );
  }
}
export const BULK_PRODUCTS_QUERY = `{
  products(query:"status:active") { edges { node {
    id title description descriptionHtml productType vendor tags status onlineStoreUrl updatedAt
    featuredMedia { ... on MediaImage { image { url altText } } }
    variants { edges { node { id sku title price compareAtPrice inventoryQuantity media { edges { node { ... on MediaImage { id image { url altText } } } } } selectedOptions { name value } } } }
    collections { edges { node { id handle title } } }
    media { edges { node { ... on MediaImage { id image { url altText } } } } }
  } } }
}`;

// Reutiliza o token do app entre leitura, carrinho e checkout no mesmo processo.
// As credenciais nunca são incluídas na chave do cache público.
let sharedClient: ShopifyClient | undefined;
export function getShopifyClient() {
  return (sharedClient ||= new ShopifyClient());
}
