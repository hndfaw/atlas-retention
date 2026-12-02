import type { paths } from "./schema.js";

export type AtlasPath = keyof paths;

export class AtlasClient {
  private readonly baseUrl: URL;

  constructor(
    baseUrl: string | URL,
    private readonly fetcher: typeof fetch = fetch,
  ) {
    const value = baseUrl instanceof URL ? baseUrl : new URL(baseUrl);
    this.baseUrl = new URL(value.href.endsWith("/") ? value.href : value.href + "/");
  }

  request<TPath extends AtlasPath>(path: TPath, init: RequestInit = {}): Promise<Response> {
    const target = new URL(String(path).replace(/^\//, ""), this.baseUrl);
    return this.fetcher(target, init);
  }
}
