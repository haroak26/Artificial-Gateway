import { db } from "./server/db";
import { providers, models } from "./shared/schema";

async function main() {
  const result = await db.select().from(providers);
  console.log("Providers:", JSON.stringify(result, null, 2));

  const modelsResult = await db
    .select({
      id: models.id,
      modelId: models.modelId,
      providerId: models.providerId,
      isEnabled: models.isEnabled,
    })
    .from(models);
  console.log("Models:", JSON.stringify(modelsResult, null, 2));
}

main().catch(console.error);
