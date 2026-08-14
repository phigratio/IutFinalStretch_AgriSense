import { describe, it, expect, beforeEach } from "vitest";
import {
  InMemoryTenantStore,
  assertTenantWriteAccess,
  TenantAccessError,
  HUB,
} from "./tenancy.js";

let store: InMemoryTenantStore;
beforeEach(() => {
  store = new InMemoryTenantStore();
});

describe("tenant resolution by district", () => {
  it("resolves a district to its tenant, else falls back to hub", async () => {
    const t = await store.createTenant({ slug: "dist-kushtia", name: "Kushtia District Office" });
    await store.addJurisdiction(t.slug, "Kushtia");

    expect(await store.resolveTenantIdForDistrict("Kushtia")).toBe(t.slug);
    expect(await store.resolveTenantIdForDistrict("kushtia")).toBe(t.slug); // case-insensitive
    expect(await store.resolveTenantIdForDistrict("Bogura")).toBe(HUB); // unclaimed -> hub
  });

  it("upazila-level jurisdiction wins over district-level", async () => {
    const a = await store.createTenant({ slug: "dist-a", name: "A" });
    const b = await store.createTenant({ slug: "dist-b", name: "B" });
    await store.addJurisdiction(a.slug, "Kushtia");
    await store.addJurisdiction(b.slug, "Kushtia", "Bheramara");

    expect(await store.resolveTenantIdForDistrict("Kushtia", "Bheramara")).toBe(b.slug);
    expect(await store.resolveTenantIdForDistrict("Kushtia", "Kumarkhali")).toBe(a.slug);
  });

  it("returns every tenant serving the same district", async () => {
    await store.createTenant({ slug: "dhaka-a", name: "Dhaka A" });
    await store.createTenant({ slug: "dhaka-b", name: "Dhaka B" });
    await store.createTenant({ slug: "outside", name: "Outside" });
    await store.addJurisdiction("dhaka-a", "Dhaka");
    await store.addJurisdiction("dhaka-b", "dhaka");
    await store.addJurisdiction("outside", "Chattogram");

    await expect(store.listTenantsForDistrict("DHAKA")).resolves.toEqual([
      expect.objectContaining({ slug: "dhaka-a" }),
      expect.objectContaining({ slug: "dhaka-b" }),
    ]);
  });
});

describe("write access", () => {
  it("returns a tenant member's dashboard context with its district", async () => {
    const tenant = await store.createTenant({ slug: "dist-kushtia", name: "Kushtia Office" });
    await store.addJurisdiction(tenant.slug, "Kushtia");
    await store.addMember(tenant.slug, "user-1", "tenant_admin");

    await expect(store.getTenantForUser("user-1")).resolves.toMatchObject({
      slug: "dist-kushtia",
      role: "tenant_admin",
      jurisdictions: [{ district: "Kushtia" }],
    });
  });

  it("allows a tenant_admin member to write their tenant", async () => {
    const t = await store.createTenant({ slug: "dist-kushtia", name: "K" });
    await store.addMember(t.id, "user-1", "tenant_admin");
    await expect(assertTenantWriteAccess(store, "user-1", t.id)).resolves.toBeUndefined();
  });

  it("rejects a non-member", async () => {
    const t = await store.createTenant({ slug: "dist-kushtia", name: "K" });
    await expect(assertTenantWriteAccess(store, "stranger", t.id)).rejects.toThrow(TenantAccessError);
  });

  it("writing the hub requires hub_admin, not tenant_admin", async () => {
    await store.addMember(HUB, "user-2", "tenant_admin");
    await expect(assertTenantWriteAccess(store, "user-2", HUB)).rejects.toThrow(/hub_admin/);
    await store.addMember(HUB, "user-3", "hub_admin");
    await expect(assertTenantWriteAccess(store, "user-3", HUB)).resolves.toBeUndefined();
  });

  it("a tenant member cannot write another tenant (isolation)", async () => {
    const a = await store.createTenant({ slug: "dist-a", name: "A" });
    const b = await store.createTenant({ slug: "dist-b", name: "B" });
    await store.addMember(a.id, "user-a", "tenant_admin");
    await expect(assertTenantWriteAccess(store, "user-a", b.id)).rejects.toThrow(TenantAccessError);
  });
});
