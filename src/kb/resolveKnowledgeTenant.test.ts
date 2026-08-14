import { describe, expect, it } from "vitest";
import { InMemoryTenantStore } from "./tenancy.js";
import { resolveKnowledgeTenant, resolveKnowledgeTenants } from "./resolveKnowledgeTenant.js";

describe("resolveKnowledgeTenant", () => {
  it("uses explicit tenant, then membership, then location jurisdiction", async () => {
    const store = new InMemoryTenantStore();
    await store.createTenant({ slug: "dist-bogura", name: "Bogura Office" });
    await store.createTenant({ slug: "coop-member", name: "Member Cooperative" });
    await store.addJurisdiction("dist-bogura", "Bogura");
    await store.addMember("coop-member", "user-1", "tenant_admin");

    await expect(resolveKnowledgeTenant({ tenantId: "explicit" }, store)).resolves.toBe("explicit");
    await expect(resolveKnowledgeTenant({ userId: "user-1", locationText: "Bogura" }, store)).resolves.toBe("coop-member");
    await expect(resolveKnowledgeTenant({ locationText: "Bogura, Bangladesh" }, store)).resolves.toBe("dist-bogura");
    await expect(resolveKnowledgeTenant({ locationText: "Unknown" }, store)).resolves.toBeUndefined();
  });

  it("returns all regional tenants for a farmer in a multi-tenant district", async () => {
    const store = new InMemoryTenantStore();
    await store.createTenant({ slug: "dhaka-a", name: "Dhaka A" });
    await store.createTenant({ slug: "dhaka-b", name: "Dhaka B" });
    await store.addJurisdiction("dhaka-a", "Dhaka");
    await store.addJurisdiction("dhaka-b", "Dhaka");

    await expect(resolveKnowledgeTenants({ locationText: "Dhaka, Bangladesh" }, store))
      .resolves.toEqual(["dhaka-a", "dhaka-b"]);
  });
});
