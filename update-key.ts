import { db } from "./server/db";
import { providers } from "./shared/schema";
import { eq } from "drizzle-orm";

async function main() {
  const openaiKey = process.env.UPSTREAM_OPENAI_API_KEY;
  if (openaiKey) {
    await db
      .update(providers)
      .set({ apiKey: openaiKey })
      .where(eq(providers.name, "openai"));
    console.log("Updated OpenAI provider API key");
  }
}

main().catch(console.error);
