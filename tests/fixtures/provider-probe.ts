/**
 * Drives extensions/tako-provider.ts with a fake ExtensionAPI and a stubbed
 * catalog fetch, then prints what was registered. The raw key is never
 * printed; the test compares SHA-256 fingerprints.
 */
import { createHash } from "node:crypto";
import extension from "../../extensions/tako-provider.ts";

type Registered = {
  name: string;
  baseUrl: string;
  apiKeySha256: string | null;
  modelIds: string[];
  models: { id: string; input: string[]; maxTokens: number }[];
};

const registered: Registered[] = [];
const pi = {
  registerProvider(name: string, config: { baseUrl?: string; apiKey?: string; models?: { id: string; input: string[]; maxTokens: number }[] }) {
    registered.push({
      name,
      baseUrl: config.baseUrl ?? "",
      apiKeySha256:
        typeof config.apiKey === "string" ? createHash("sha256").update(config.apiKey).digest("hex") : null,
      modelIds: (config.models ?? []).map((model) => model.id),
      models: (config.models ?? []).map((m) => ({ id: m.id, input: m.input, maxTokens: m.maxTokens })),
    });
  },
  on() {},
};

const catalog = {
  models: [
    { slug: "fixture-chat", display_name: "Fixture Chat", context_window: 131072, model_category: "chat" },
    { slug: "local/qwen38-ablit", display_name: "local/qwen38-ablit (27.3B)", context_window: 262144, max_output_tokens: 32768, model_category: "chat", input_modalities: ["text", "image", "video"], capability_tags: ["chat.vision"] },
  ],
};
globalThis.fetch = async () =>
  new Response(JSON.stringify(catalog), { status: 200, headers: { "Content-Type": "application/json" } });

await extension(pi as never);
process.stdout.write(JSON.stringify({ registered }));
