import { getKbRuntime } from "./runtime.js";
import { HUB, type TenantStore } from "./tenancy.js";

export interface KnowledgeTenantInput {
  tenantId?: string;
  userId?: string;
  locationText?: string;
}

/**
 * Resolve the farmer's knowledge namespace consistently for every agent tool:
 * explicit tenant -> user membership -> location jurisdiction -> global hub.
 * Returning undefined makes the LangGraph skip tenant retrieval and use global.
 */
export async function resolveKnowledgeTenant(
  input: KnowledgeTenantInput,
  store: TenantStore = getKbRuntime().tenantStore,
): Promise<string | undefined> {
  return (await resolveKnowledgeTenants(input, store))[0];
}

/**
 * Resolve every tenant namespace associated with the farmer's region. An
 * explicit tenant remains an intentional single-tenant override; otherwise a
 * farmer can inherit multiple district/upazila tenant namespaces.
 */
export async function resolveKnowledgeTenants(
  input: KnowledgeTenantInput,
  store: TenantStore = getKbRuntime().tenantStore,
): Promise<string[]> {
  if (input.tenantId && input.tenantId !== HUB) return [input.tenantId];

  if (input.userId) {
    const associated = await store.getTenantsForUser(input.userId);
    const slugs = associated.map((tenant) => tenant.slug).filter((slug) => slug !== HUB);
    if (slugs.length) return [...new Set(slugs)];
  }

  const locationCandidates = [...new Set(
    (input.locationText ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .reverse(),
  )];
  for (const district of locationCandidates) {
    const resolved = await store.listTenantsForDistrict(district);
    if (resolved.length) return resolved.map((tenant) => tenant.slug);
  }
  return [];
}
