import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import Fastify from "fastify";
import fastifyCookie from "@fastify/cookie";
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import { Collection, PermissionsBitField, type Guild } from "discord.js";
import type { BotClient, Config } from "../../src/types.js";

const dataDir = mkdtempSync(path.join(tmpdir(), "leb-test-session-access-"));
process.env.DATA_DIR = dataDir;
process.env.LOG_DIR = path.join(dataDir, "logs");

const { registerAuthRoutes } = await import("../../src/web/auth.js");
const { createSession } = await import("../../src/db/sessionsRepository.js");
const { initMemberCache } = await import("../../src/services/memberCache.js");
const { WEB_SESSION_COOKIE_NAME } = await import("../../src/constants.js");

const noPermissions = { permissions: new PermissionsBitField() };
const members = new Collection([["member-without-role", { roles: { cache: new Collection() } }]]);
const guild = {
  name: "Test",
  ownerId: "someone-else",
  roles: { everyone: noPermissions, cache: new Collection() },
  members: { cache: members, fetch: async () => members },
} as unknown as Guild;
const client = { guilds: { cache: new Collection([["guild-1", guild]]) } } as unknown as BotClient;
const config = {
  botOwnerId: "owner-1",
  guildId: "guild-1",
  timezone: "Europe/Berlin",
  devMockDiscord: false,
  web: { publicUrls: ["http://localhost"], clientSecret: "x" },
} as unknown as Config;

test("GET /api/me answers 401 when a valid session no longer resolves to any role", async () => {
  await initMemberCache(guild);
  const app = Fastify().withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(fastifyCookie, { secret: "test-secret-at-least-32-characters-long" });
  registerAuthRoutes(app, client, config);
  await app.ready();

  createSession({
    id: "session-1",
    userId: "member-without-role",
    username: "Former Admin",
    avatar: null,
    role: "admin",
    expiresAt: Date.now() + 60_000,
  });

  const response = await app.inject({
    method: "GET",
    url: "/api/me",
    cookies: { [WEB_SESSION_COOKIE_NAME]: app.signCookie("session-1") },
  });

  assert.equal(response.statusCode, 401);
  await app.close();
});
