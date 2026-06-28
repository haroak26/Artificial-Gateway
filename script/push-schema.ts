import { db } from "../server/db";

async function main() {
  await db.execute(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      display_name TEXT,
      avatar_url TEXT,
      google_id TEXT UNIQUE,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      email_verified BOOLEAN DEFAULT false NOT NULL,
      email_verification_token TEXT,
      email_verification_expiry TIMESTAMP,
      pending_email TEXT,
      pending_email_token TEXT,
      pending_email_expiry TIMESTAMP,
      password_reset_token TEXT,
      password_reset_expiry TIMESTAMP,
      newsletter_subscribed BOOLEAN DEFAULT true NOT NULL,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      plan TEXT DEFAULT 'free' NOT NULL,
      subscription_status TEXT,
      plan_renews_at TIMESTAMP,
      cancel_at_period_end BOOLEAN DEFAULT false NOT NULL,
      email_change_count INTEGER DEFAULT 0 NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspaces (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id UUID NOT NULL,
      name TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS providers (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      base_url TEXT NOT NULL,
      api_key TEXT NOT NULL,
      is_enabled BOOLEAN DEFAULT true NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS models (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      provider_id UUID NOT NULL,
      model_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      description TEXT,
      context_length INTEGER,
      pricing_prompt DOUBLE PRECISION DEFAULT 0 NOT NULL,
      pricing_completion DOUBLE PRECISION DEFAULT 0 NOT NULL,
      is_enabled BOOLEAN DEFAULT true NOT NULL,
      is_featured BOOLEAN DEFAULT false NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workspace_id UUID NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      key_prefix TEXT NOT NULL,
      name TEXT DEFAULT 'Default' NOT NULL,
      last_used_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS usage_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workspace_id UUID NOT NULL,
      api_key_id UUID,
      model_id UUID,
      provider_id UUID NOT NULL,
      model_name TEXT NOT NULL,
      prompt_tokens INTEGER DEFAULT 0 NOT NULL,
      completion_tokens INTEGER DEFAULT 0 NOT NULL,
      total_tokens INTEGER DEFAULT 0 NOT NULL,
      cost_usd DOUBLE PRECISION DEFAULT 0 NOT NULL,
      status INTEGER DEFAULT 200 NOT NULL,
      duration_ms INTEGER,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      workspace_id UUID,
      title TEXT DEFAULT 'New conversation' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      conversation_id UUID NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
  `);
  console.log("All tables created successfully");
}
main().catch(err => { console.error(err); process.exit(1); });
