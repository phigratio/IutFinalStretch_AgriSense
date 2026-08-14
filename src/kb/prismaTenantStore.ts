/**
 * Postgres-backed TenantStore + TableOverrideStore (used when DATABASE_URL is set). The
 * canonical tenant string used across the KB is the tenant SLUG ("hub", "dist-kushtia"); these
 * stores translate slug ↔ uuid for the FK-bearing tables. Unverified against a live DB in CI —
 * exercised only when the Postgres stack is up.
 */

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { HUB, type TenantStore, type TenantRecord, type TenantRole, type CreateTenantInput, type TenantContextRecord } from "./tenancy.js";
import {
  resolveTableFrom,
  type TableOverrideStore,
  type TableOverride,
  type TableKind,
} from "./tableStore.js";

export class PrismaTenantStore implements TenantStore {
  private prisma: PrismaClient;

  constructor(databaseUrl: string) {
    this.prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  }

  async createTenant(input: CreateTenantInput): Promise<TenantRecord> {
    const t = await this.prisma.tenant.create({
      data: { slug: input.slug, name: input.name, kind: input.kind ?? "district" },
    });
    return { id: t.id, slug: t.slug, name: t.name, kind: t.kind };
  }

  async getTenantBySlug(slug: string): Promise<TenantRecord | undefined> {
    const t = await this.prisma.tenant.findUnique({ where: { slug } });
    return t ? { id: t.id, slug: t.slug, name: t.name, kind: t.kind } : undefined;
  }

  async updateTenant(slug: string, input: Partial<Pick<CreateTenantInput, "name" | "kind">>): Promise<TenantRecord | undefined> {
    const existing = await this.prisma.tenant.findUnique({ where: { slug } });
    if (!existing) return undefined;
    const t = await this.prisma.tenant.update({ where: { slug }, data: input });
    return { id: t.id, slug: t.slug, name: t.name, kind: t.kind };
  }

  async deleteTenant(slug: string): Promise<boolean> {
    if (slug === HUB) throw new Error("The hub tenant cannot be deleted");
    const result = await this.prisma.tenant.deleteMany({ where: { slug } });
    return result.count > 0;
  }

  private async idForSlug(slug: string): Promise<string | undefined> {
    const t = await this.prisma.tenant.findUnique({ where: { slug }, select: { id: true } });
    return t?.id;
  }

  async addJurisdiction(tenantSlug: string, district: string, upazila?: string): Promise<void> {
    const id = await this.idForSlug(tenantSlug);
    if (!id) throw new Error(`Unknown tenant ${tenantSlug}`);
    await this.prisma.tenantJurisdiction.create({
      data: { tenantId: id, district, upazila: upazila ?? null },
    });
  }

  async resolveTenantIdForDistrict(district: string, upazila?: string): Promise<string> {
    return (await this.listTenantsForDistrict(district, upazila))[0]?.slug ?? HUB;
  }

  async listTenantsForDistrict(district: string, upazila?: string): Promise<TenantRecord[]> {
    const rows = await this.prisma.tenantJurisdiction.findMany({
      where: {
        district: { equals: district, mode: "insensitive" },
        OR: upazila
          ? [{ upazila: null }, { upazila: { equals: upazila, mode: "insensitive" } }]
          : [{ upazila: null }],
      },
      include: { tenant: true },
    });
    const unique = new Map<string, TenantRecord>();
    rows
      .sort((left, right) => Number(Boolean(right.upazila)) - Number(Boolean(left.upazila)) || left.tenant.slug.localeCompare(right.tenant.slug))
      .forEach(({ tenant }) => unique.set(tenant.slug, {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        kind: tenant.kind,
      }));
    return [...unique.values()];
  }

  async addMember(tenantSlug: string, userId: string, role: TenantRole): Promise<void> {
    const id = await this.idForSlug(tenantSlug);
    if (!id) throw new Error(`Unknown tenant ${tenantSlug}`);
    await this.prisma.tenantMember.create({ data: { tenantId: id, userId, role } });
  }

  async getMemberRole(tenantSlug: string, userId: string): Promise<TenantRole | undefined> {
    const id = await this.idForSlug(tenantSlug);
    if (!id) return undefined;
    const m = await this.prisma.tenantMember.findFirst({ where: { tenantId: id, userId } });
    return (m?.role as TenantRole | undefined) ?? undefined;
  }

  async getTenantForUser(userId: string): Promise<TenantContextRecord | undefined> {
    return (await this.getTenantsForUser(userId))[0];
  }

  async getTenantsForUser(userId: string): Promise<TenantContextRecord[]> {
    const memberships = await this.prisma.tenantMember.findMany({
      where: { userId },
      include: { tenant: { include: { jurisdictions: true } } },
      orderBy: { tenant: { slug: "asc" } },
    });
    return memberships.map((membership) => ({
      id: membership.tenant.id,
      slug: membership.tenant.slug,
      name: membership.tenant.name,
      kind: membership.tenant.kind,
      role: membership.role as TenantRole,
      jurisdictions: membership.tenant.jurisdictions.map(({ district, upazila }) => ({
        district,
        upazila: upazila ?? undefined,
      })),
    }));
  }
}

export class PrismaTableOverrideStore implements TableOverrideStore {
  private prisma: PrismaClient;

  constructor(databaseUrl: string) {
    this.prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  }

  async addOverride(o: TableOverride): Promise<void> {
    await this.prisma.kbTableOverride.create({
      data: {
        tenantId: o.tenantId,
        kind: o.kind,
        cropId: o.cropId,
        district: o.district ?? null,
        payload: o.payload as object,
        source: o.source,
        dataOrigin: o.dataOrigin,
      },
    });
  }

  async list(kind: TableKind, cropId: string): Promise<TableOverride[]> {
    const rows = await this.prisma.kbTableOverride.findMany({ where: { kind, cropId } });
    return rows.map((r) => ({
      tenantId: r.tenantId,
      kind: r.kind as TableKind,
      cropId: r.cropId,
      district: r.district ?? undefined,
      payload: r.payload,
      source: r.source,
      dataOrigin: r.dataOrigin,
    }));
  }
}

/** Convenience re-export so callers can resolve without importing tableStore separately. */
export { resolveTableFrom };
