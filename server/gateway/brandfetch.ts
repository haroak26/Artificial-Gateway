const BRANDFETCH_API_KEY = process.env.BRANDFETCH_API_KEY;

const DOMAIN_MAP: Record<string, string> = {
  openai: "openai.com",
  anthropic: "anthropic.com",
  google: "google.com",
  deepmind: "deepmind.google",
  mistral: "mistral.ai",
  "xai": "x.ai",
  "liquid ai": "liquid.ai",
  qwen: "alibaba.com",
  moonshot: "kimi.moonshot.cn",
  elevenlabs: "elevenlabs.io",
  minimax: "minimaxi.com",
  "stability ai": "stability.ai",
  meta: "meta.com",
  cohere: "cohere.com",
  perplexity: "perplexity.ai",
  together: "together.ai",
  groq: "groq.com",
  fireworks: "fireworks.ai",
  replicate: "replicate.com",
  huggingface: "huggingface.co",
  azure: "microsoft.com",
  bedrock: "aws.com",
  vertex: "google.com",
};

function getDomain(name: string): string | undefined {
  const key = name.toLowerCase().trim();
  if (DOMAIN_MAP[key]) return DOMAIN_MAP[key];
  const nameParts = name.split(/[\s_/-]+/);
  for (const part of nameParts) {
    if (DOMAIN_MAP[part.toLowerCase()]) return DOMAIN_MAP[part.toLowerCase()];
  }
  return undefined;
}

export async function fetchBrandLogoUrl(name: string): Promise<string | null> {
  const domain = getDomain(name);
  if (!domain) return null;

  const apiUrl = `https://api.brandfetch.io/v2/brands/${domain}`;

  try {
    if (BRANDFETCH_API_KEY) {
      const res = await fetch(apiUrl, {
        headers: { Authorization: `Bearer ${BRANDFETCH_API_KEY}` },
      });
      if (res.ok) {
        const data = await res.json();
        const logos = data?.logos;
        if (logos) {
          const logo = logos.find((l: any) => l.type === "logo") || logos[0];
          const image = logo?.formats?.find((f: any) => f.format === "svg") || logo?.formats?.[0];
          if (image?.src) return image.src;
        }
      }
    }
  } catch {
  }

  return `https://img.brandfetch.io/${domain}?w=128&h=128&fit=crop&c=1`;
}
