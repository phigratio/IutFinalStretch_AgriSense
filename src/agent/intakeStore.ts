/**
 * Persistence boundary for T0-1 intake. Postgres is the source of truth for
 * profiles/sessions/traces; tests use the in-memory implementation.
 */
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "../config.js";
import { PrismaClient, type Prisma } from "../generated/prisma/client.js";
import { normalizeLanguage } from "../language/localization.js";
import { type IntakeField, type IntakeProfile, type IntakeTraceEvent } from "./intakeSchema.js";

export interface IntakeStore {
  loadOrCreate(input: {
    sessionId?: string;
    userId?: string;
    farmerId?: string;
    farmId?: string;
    bdappsMobile?: string;
    channel?: string;
    preferredLanguage?: string;
  }): Promise<IntakeProfile>;
  saveProfile(profile: IntakeProfile, missingFields: IntakeField[], status: string): Promise<IntakeProfile>;
  saveTrace(sessionId: string, event: IntakeTraceEvent): Promise<void>;
  close?(): Promise<void>;
}

interface JoinedProfileRow {
  session_id: string;
  farmer_id: string;
  farm_id: string;
  preferred_name: string | null;
  bdapps_mobile: string | null;
  preferred_language: string;
  location_text: string | null;
  latitude: string | null;
  longitude: string | null;
  size_acres: string | null;
  soil_type: string | null;
  water_availability: string | null;
  budget_bdt: string | null;
  target_season: string | null;
  current_crop: string | null;
}

export class InMemoryIntakeStore implements IntakeStore {
  private profiles = new Map<string, IntakeProfile>();
  private profileOwners = new Map<string, string>();
  readonly traces = new Map<string, IntakeTraceEvent[]>();

  async loadOrCreate(input: {
    sessionId?: string;
    userId?: string;
    farmerId?: string;
    farmId?: string;
    bdappsMobile?: string;
    preferredLanguage?: string;
  }): Promise<IntakeProfile> {
    if (input.sessionId) {
      const existing = this.profiles.get(input.sessionId);
      if (existing && (!input.userId || this.profileOwners.get(input.sessionId) === input.userId)) return existing;
    }

    if (input.userId) {
      const ownedSessionId = [...this.profileOwners.entries()].find(([, owner]) => owner === input.userId)?.[0];
      const existing = ownedSessionId ? this.profiles.get(ownedSessionId) : undefined;
      if (existing) return existing;
    }

    const profile: IntakeProfile = {
      sessionId: input.userId ? randomUUID() : input.sessionId ?? randomUUID(),
      farmerId: input.userId ? randomUUID() : input.farmerId ?? randomUUID(),
      farmId: input.userId ? randomUUID() : input.farmId ?? randomUUID(),
      bdappsMobile: input.bdappsMobile,
      preferredLanguage: normalizeLanguage(input.preferredLanguage) ?? "en",
    };
    this.profiles.set(profile.sessionId!, profile);
    if (input.userId) this.profileOwners.set(profile.sessionId!, input.userId);
    return profile;
  }

  async saveProfile(profile: IntakeProfile): Promise<IntakeProfile> {
    this.profiles.set(profile.sessionId!, profile);
    return profile;
  }

  async saveTrace(sessionId: string, event: IntakeTraceEvent): Promise<void> {
    const events = this.traces.get(sessionId) ?? [];
    events.push(event);
    this.traces.set(sessionId, events);
  }
}

export class PostgresIntakeStore implements IntakeStore {
  private prisma: PrismaClient;

  constructor(databaseUrl: string) {
    this.prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
    });
  }

  async loadOrCreate(input: {
    sessionId?: string;
    userId?: string;
    farmerId?: string;
    farmId?: string;
    bdappsMobile?: string;
    channel?: string;
    preferredLanguage?: string;
  }): Promise<IntakeProfile> {
    if (input.userId) {
      if (input.sessionId) {
        const profile = await this.findBySessionId(input.sessionId, input.userId);
        if (profile) return profile;
      }

      if (input.farmId) {
        const profile = await this.findByFarmId(input.farmId, input.userId);
        if (profile) return profile;
      }

      const profile = await this.findByUserId(input.userId);
      if (profile) return profile;
    } else {
      if (input.sessionId) {
        const profile = await this.findBySessionId(input.sessionId);
        if (profile) return profile;
      }

      if (input.farmId) {
        const profile = await this.findByFarmId(input.farmId);
        if (profile) return profile;
      }
    }

    // Client-side IDs are navigation hints, never authority. When a request is
    // authenticated and none of those IDs belongs to the user, start a clean
    // profile instead of attaching another farmer's records to this account.
    const farmerId = input.userId ? randomUUID() : input.farmerId ?? randomUUID();
    const farmId = input.userId ? randomUUID() : input.farmId ?? randomUUID();
    const sessionId = input.userId ? randomUUID() : input.sessionId ?? randomUUID();

    await this.prisma.$executeRaw`
      INSERT INTO "farmer_profiles" (
        "id", "user_id", "bdapps_mobile", "preferred_language", "created_at", "updated_at"
      )
      VALUES (
        ${farmerId}::uuid,
        ${uuidOrNull(input.userId)}::uuid,
        ${input.bdappsMobile ?? null},
        ${normalizeLanguage(input.preferredLanguage) ?? "en"},
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("id") DO UPDATE SET
        "user_id" = COALESCE(EXCLUDED."user_id", "farmer_profiles"."user_id"),
        "bdapps_mobile" = COALESCE(EXCLUDED."bdapps_mobile", "farmer_profiles"."bdapps_mobile"),
        "preferred_language" = COALESCE(EXCLUDED."preferred_language", "farmer_profiles"."preferred_language"),
        "updated_at" = CURRENT_TIMESTAMP
    `;

    await this.prisma.$executeRaw`
      INSERT INTO "farm_profiles" ("id", "farmer_id", "created_at", "updated_at")
      VALUES (${farmId}::uuid, ${farmerId}::uuid, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT ("id") DO NOTHING
    `;

    await this.prisma.$executeRaw`
      INSERT INTO "agent_sessions" (
        "id", "user_id", "farmer_id", "farm_id", "channel", "status", "created_at", "updated_at"
      )
      VALUES (
        ${sessionId}::uuid,
        ${uuidOrNull(input.userId)}::uuid,
        ${farmerId}::uuid,
        ${farmId}::uuid,
        ${input.channel ?? "web"},
        'intake',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("id") DO NOTHING
    `;

    return (await this.findBySessionId(sessionId))!;
  }

  async saveProfile(profile: IntakeProfile, missingFields: IntakeField[], status: string): Promise<IntakeProfile> {
    await this.prisma.$executeRaw`
      UPDATE "farmer_profiles"
      SET
        "preferred_name" = ${profile.farmerName ?? null},
        "bdapps_mobile" = ${profile.bdappsMobile ?? null},
        "preferred_language" = ${normalizeLanguage(profile.preferredLanguage) ?? "en"},
        "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${profile.farmerId}::uuid
    `;

    await this.prisma.$executeRaw`
      UPDATE "farm_profiles"
      SET
        "location_text" = ${profile.locationText ?? null},
        "latitude" = ${profile.latitude ?? null},
        "longitude" = ${profile.longitude ?? null},
        "size_acres" = ${profile.sizeAcres ?? null},
        "soil_type" = ${profile.soilType ?? null},
        "water_availability" = ${profile.waterAvailability ?? null},
        "budget_bdt" = ${profile.budgetBdt ?? null},
        "target_season" = ${profile.targetSeason ?? null},
        "current_crop" = ${profile.currentCrop ?? null},
        "metadata" = ${toJsonb(metadataFor(profile))}::jsonb,
        "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${profile.farmId}::uuid
    `;

    await this.prisma.$executeRaw`
      UPDATE "agent_sessions"
      SET
        "missing_fields" = ${missingFields},
        "status" = ${status},
        "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${profile.sessionId}::uuid
    `;

    return (await this.findBySessionId(profile.sessionId!))!;
  }

  async saveTrace(sessionId: string, event: IntakeTraceEvent): Promise<void> {
    await this.prisma.$executeRaw`
      INSERT INTO "agent_tool_calls" (
        "id", "session_id", "tool_name", "purpose", "parameters", "raw_response",
        "status", "error_message", "finished_at"
      )
      VALUES (
        ${randomUUID()}::uuid,
        ${sessionId}::uuid,
        ${event.toolName},
        ${event.kind},
        ${toJsonb(event.parameters)}::jsonb,
        ${event.rawResponse === undefined ? null : toJsonb(event.rawResponse)}::jsonb,
        ${event.status},
        ${event.errorMessage ?? null},
        CURRENT_TIMESTAMP
      )
    `;
  }

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  private async findBySessionId(sessionId: string, userId?: string): Promise<IntakeProfile | undefined> {
    const rows = await this.prisma.$queryRaw<JoinedProfileRow[]>`
      SELECT
        s."id" AS "session_id",
        fp."id" AS "farmer_id",
        f."id" AS "farm_id",
        fp."preferred_name",
        fp."bdapps_mobile",
        fp."preferred_language",
        f."location_text",
        f."latitude"::text,
        f."longitude"::text,
        f."size_acres"::text,
        f."soil_type",
        f."water_availability",
        f."budget_bdt"::text,
        f."target_season",
        f."current_crop"
      FROM "agent_sessions" s
      JOIN "farmer_profiles" fp ON fp."id" = s."farmer_id"
      JOIN "farm_profiles" f ON f."id" = s."farm_id"
      WHERE s."id" = ${sessionId}::uuid
        AND (
          ${uuidOrNull(userId)}::uuid IS NULL
          OR s."user_id" = ${uuidOrNull(userId)}::uuid
          OR fp."user_id" = ${uuidOrNull(userId)}::uuid
        )
      LIMIT 1
    `;
    return rows[0] ? mapRow(rows[0]) : undefined;
  }

  private async findByFarmId(farmId: string, userId?: string): Promise<IntakeProfile | undefined> {
    const sessionId = randomUUID();
    const rows = await this.prisma.$queryRaw<{ farmer_id: string }[]>`
      SELECT f."farmer_id"
      FROM "farm_profiles" f
      JOIN "farmer_profiles" fp ON fp."id" = f."farmer_id"
      WHERE f."id" = ${farmId}::uuid
        AND (${uuidOrNull(userId)}::uuid IS NULL OR fp."user_id" = ${uuidOrNull(userId)}::uuid)
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) return undefined;

    await this.prisma.$executeRaw`
      INSERT INTO "agent_sessions" ("id", "user_id", "farmer_id", "farm_id", "channel", "status")
      VALUES (${sessionId}::uuid, ${uuidOrNull(userId)}::uuid, ${row.farmer_id}::uuid, ${farmId}::uuid, 'web', 'intake')
    `;

    return this.findBySessionId(sessionId, userId);
  }

  private async findByUserId(userId: string): Promise<IntakeProfile | undefined> {
    const rows = await this.prisma.$queryRaw<{ farm_id: string }[]>`
      SELECT f."id" AS "farm_id"
      FROM "farm_profiles" f
      JOIN "farmer_profiles" fp ON fp."id" = f."farmer_id"
      WHERE fp."user_id" = ${uuidOrNull(userId)}::uuid
      ORDER BY f."updated_at" DESC
      LIMIT 1
    `;
    const farmId = rows[0]?.farm_id;
    return farmId ? this.findByFarmId(farmId, userId) : undefined;
  }
}

function mapRow(row: JoinedProfileRow): IntakeProfile {
  return {
    sessionId: row.session_id,
    farmerId: row.farmer_id,
    farmId: row.farm_id,
    farmerName: row.preferred_name ?? undefined,
    bdappsMobile: row.bdapps_mobile ?? undefined,
    preferredLanguage: normalizeLanguage(row.preferred_language) ?? "en",
    locationText: row.location_text ?? undefined,
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),
    sizeAcres: toNumber(row.size_acres),
    soilType: row.soil_type ?? undefined,
    waterAvailability: row.water_availability ?? undefined,
    budgetBdt: toNumber(row.budget_bdt),
    targetSeason: row.target_season ?? undefined,
    currentCrop: row.current_crop ?? undefined,
  };
}

function toNumber(value: string | null): number | undefined {
  if (value === null) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function uuidOrNull(value: string | undefined): string | null {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ? value
    : null;
}

function metadataFor(profile: IntakeProfile): Prisma.InputJsonValue {
  return {
    sizeOriginal: profile.sizeOriginal,
  };
}

function toJsonb(value: unknown): string {
  return JSON.stringify(value ?? null);
}

let defaultIntakeStore: IntakeStore | undefined;

export function getDefaultIntakeStore(): IntakeStore {
  defaultIntakeStore ??= config.databaseUrl
    ? new PostgresIntakeStore(config.databaseUrl)
    : new InMemoryIntakeStore();
  return defaultIntakeStore;
}
