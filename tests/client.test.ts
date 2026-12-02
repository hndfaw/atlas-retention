import { describe, expect, it, vi } from "vitest";
import { AtlasClient } from "../src/client/http.js";

describe("generated-contract client", () => {
  it("accepts a path from the generated OpenAPI keys", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok"));
    const client = new AtlasClient("https://atlas.example/api/", fetcher);
    const response = await client.request("/health");
    expect(response.status).toBe(200);
    expect(fetcher).toHaveBeenCalledWith(new URL("https://atlas.example/api/health"), {});
  });

  it("keeps caller headers and method options", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    const client = new AtlasClient("https://atlas.example", fetcher);
    await client.request("/api/v1/datasets", {
      method: "POST",
      headers: { "x-atlas-user": "reader" },
    });
    expect(fetcher).toHaveBeenCalledWith(new URL("https://atlas.example/api/v1/datasets"), {
      method: "POST",
      headers: { "x-atlas-user": "reader" },
    });
  });

  it("accepts a URL base with a path prefix", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok"));
    const client = new AtlasClient(new URL("https://atlas.example/v1/"), fetcher);
    await client.request("/health");
    expect(fetcher).toHaveBeenCalledWith(new URL("https://atlas.example/v1/health"), {});
  });
});
