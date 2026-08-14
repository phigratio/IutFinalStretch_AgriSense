import { Router } from "express";
import { authenticate, requireRole, type AuthenticatedRequest } from "../middleware/authenticate.js";
import { getDefaultOnboardingStore, getOnboardingMissingFields, isOnboardingComplete, type OnboardingStore, type OnboardingInput } from "../onboarding/store.js";
import { getDefaultAuthStore, type AuthStore } from "../auth/store.js";
import { getKbRuntime } from "../kb/runtime.js";
import type { TenantContextRecord, TenantRecord } from "../kb/tenancy.js";
import { reverseGeocodeLocation } from "../tools/weather.js";

/** Injectable runtime so the routes are testable with in-memory stores. */
export interface OnboardingRuntime {
  onboarding: OnboardingStore;
  auth: AuthStore;
}
let runtime: OnboardingRuntime | null = null;
function rt(): OnboardingRuntime {
  runtime ??= { onboarding: getDefaultOnboardingStore(), auth: getDefaultAuthStore() };
  return runtime;
}
export function setOnboardingRuntime(partial: Partial<OnboardingRuntime>): void {
  runtime = { ...rt(), ...partial };
}

function uid(req: unknown): string {
  return (req as AuthenticatedRequest).auth!.sub;
}
function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "tenant";
}

function readProfileFields(body: Record<string, unknown>): Partial<OnboardingInput> {
  return {
    fullName: typeof body.fullName === "string" ? body.fullName : undefined,
    phone: typeof body.phone === "string" ? body.phone : undefined,
    upazila: typeof body.upazila === "string" ? body.upazila : undefined,
    farmSizeDecimals: body.farmSizeDecimals != null ? Number(body.farmSizeDecimals) : undefined,
    soilTexture: typeof body.soilTexture === "string" ? body.soilTexture : undefined,
    waterAvailability: typeof body.waterAvailability === "string" ? body.waterAvailability : undefined,
    budgetBdt: body.budgetBdt != null ? Number(body.budgetBdt) : undefined,
    targetSeason: typeof body.targetSeason === "string" ? body.targetSeason : undefined,
  };
}

export const onboardingRouter: Router = Router();

// ---- User onboarding (any authenticated user) ------------------------------

/** Current user's role + onboarding status (drives the Bengali onboarding screen). */
onboardingRouter.get("/onboarding/me", authenticate, async (req, res, next) => {
  try {
    const userId = uid(req);
    const [user, onboarding, tenantRequest, assistRequest] = await Promise.all([
      rt().auth.findUserById(userId),
      rt().onboarding.getOnboardingByUser(userId),
      rt().onboarding.getLatestTenantRequestByUser(userId),
      rt().onboarding.getLatestAssistRequestByUser(userId),
    ]);
    const regionalTenants = await tenantsForRegion(
      onboarding?.district ?? assistRequest?.district,
      onboarding?.upazila ?? assistRequest?.upazila,
    );
    res.json({
      role: user?.role ?? "user",
      onboarding: onboarding ?? null,
      profileComplete: isOnboardingComplete(onboarding),
      missingFields: getOnboardingMissingFields(onboarding),
      tenantRequest: tenantRequest ?? null,
      assistRequest: assistRequest ?? null,
      regionalTenants,
    });
  } catch (err) {
    next(err);
  }
});

/** Browser coordinates -> editable district/upazila defaults for onboarding forms. */
onboardingRouter.get("/onboarding/location-defaults", authenticate, async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ error: "Valid lat and lon query parameters are required" });
      return;
    }
    res.json(await reverseGeocodeLocation(lat, lon));
  } catch (err) {
    next(err);
  }
});

/** Approved tenant's own namespace and district, used by the tenant dashboard. */
onboardingRouter.get("/tenant/context", authenticate, requireRole("tenant"), async (req, res, next) => {
  try {
    const tenant = await getKbRuntime().tenantStore.getTenantForUser(uid(req));
    if (!tenant) {
      res.status(404).json({ error: "No approved tenant membership was found" });
      return;
    }
    res.json(tenant);
  } catch (err) {
    next(err);
  }
});

/** Choice A — request to become a tenant (admin decides). */
onboardingRouter.post("/onboarding/tenant-request", authenticate, async (req, res, next) => {
  try {
    const b = req.body as Record<string, unknown>;
    if (typeof b.orgName !== "string" || typeof b.district !== "string" || typeof b.phone !== "string" || !b.orgName.trim() || !b.district.trim() || !b.phone.trim()) {
      res.status(400).json({ error: "orgName, district and phone are required" });
      return;
    }
    const created = await rt().onboarding.createTenantRequest({
      userId: uid(req),
      orgName: b.orgName.trim(),
      district: b.district.trim(),
      upazila: typeof b.upazila === "string" ? b.upazila : undefined,
      phone: b.phone.trim(),
      note: typeof b.note === "string" ? b.note : undefined,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

/** Choice B — fill your own farmer profile. */
onboardingRouter.post("/onboarding/profile", authenticate, async (req, res, next) => {
  try {
    const b = req.body as Record<string, unknown>;
    if (typeof b.district !== "string" || typeof b.phone !== "string" || !b.district.trim() || !b.phone.trim()) {
      res.status(400).json({ error: "district and phone are required" });
      return;
    }
    const saved = await rt().onboarding.upsertOnboarding({
      userId: uid(req),
      district: b.district.trim(),
      filledBy: "self",
      ...readProfileFields(b),
    });
    res.status(201).json({
      ...saved,
      regionalTenants: await tenantsForRegion(saved.district, saved.upazila),
    });
  } catch (err) {
    next(err);
  }
});

/** Choice C — ask a tenant to fill your profile for you. */
onboardingRouter.post("/onboarding/assist-request", authenticate, async (req, res, next) => {
  try {
    const b = req.body as Record<string, unknown>;
    if (typeof b.district !== "string" || typeof b.phone !== "string" || !b.district.trim() || !b.phone.trim()) {
      res.status(400).json({ error: "district and phone are required" });
      return;
    }
    const created = await rt().onboarding.createAssistRequest({
      userId: uid(req),
      fullName: typeof b.fullName === "string" ? b.fullName : undefined,
      phone: b.phone.trim(),
      district: b.district.trim(),
      upazila: typeof b.upazila === "string" ? b.upazila : undefined,
      note: typeof b.note === "string" ? b.note : undefined,
    });
    const eligibleTenants = await tenantsForRegion(created.district, created.upazila);
    res.status(201).json({
      ...created,
      eligibleTenants,
      routingStatus: eligibleTenants.length ? "routed" : "waiting-for-regional-tenant",
    });
  } catch (err) {
    next(err);
  }
});

// ---- Admin ------------------------------------------------------------------

onboardingRouter.get("/admin/tenant-requests", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    const status = req.query.status as "pending" | "approved" | "rejected" | undefined;
    res.json(await rt().onboarding.listTenantRequests(status));
  } catch (err) {
    next(err);
  }
});

/** Approve a tenant request: grant the tenant role, create the Tenant + jurisdiction + membership. */
onboardingRouter.post("/admin/tenant-requests/:id/approve", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    const reqRec = await rt().onboarding.getTenantRequest(String(req.params.id));
    if (!reqRec) {
      res.status(404).json({ error: "Tenant request not found" });
      return;
    }
    const { tenantStore } = getKbRuntime();
    const slug = `${slugify(reqRec.orgName)}-${reqRec.id.slice(0, 4)}`;
    await tenantStore.createTenant({ slug, name: reqRec.orgName, kind: "district" });
    // Every approved tenant owns its full district KB namespace. Keep the
    // upazila as an additional, more-specific jurisdiction when supplied.
    await tenantStore.addJurisdiction(slug, reqRec.district);
    if (reqRec.upazila) await tenantStore.addJurisdiction(slug, reqRec.district, reqRec.upazila);
    await tenantStore.addMember(slug, reqRec.userId, "tenant_admin");
    await rt().auth.setUserRole(reqRec.userId, "tenant");
    const decided = await rt().onboarding.decideTenantRequest(reqRec.id, "approved", uid(req));
    res.json({ ok: true, tenantSlug: slug, request: decided });
  } catch (err) {
    next(err);
  }
});

onboardingRouter.post("/admin/tenant-requests/:id/reject", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    const decided = await rt().onboarding.decideTenantRequest(String(req.params.id), "rejected", uid(req));
    if (!decided) {
      res.status(404).json({ error: "Tenant request not found" });
      return;
    }
    res.json({ ok: true, request: decided });
  } catch (err) {
    next(err);
  }
});

/** Directly set a user's role (user | tenant | admin). */
onboardingRouter.post("/admin/users/:id/role", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    const role = (req.body as { role?: string }).role;
    if (role !== "user" && role !== "tenant" && role !== "admin") {
      res.status(400).json({ error: "role must be user, tenant or admin" });
      return;
    }
    const updated = await rt().auth.setUserRole(String(req.params.id), role);
    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ id: updated.id, email: updated.email, role: updated.role });
  } catch (err) {
    next(err);
  }
});

// ---- Tenant -----------------------------------------------------------------

/** Resolve the authenticated operator's real tenant memberships and jurisdictions. */
async function requireEffectiveTenants(
  req: unknown,
  res: { status(code: number): { json(body: unknown): void } },
): Promise<TenantContextRecord[] | undefined> {
  const user = await rt().auth.findUserById(uid(req));
  if (user?.role !== "tenant" && user?.role !== "admin") {
    res.status(403).json({ error: "Your tenant request must be approved before you can access this dashboard" });
    return undefined;
  }
  const tenants = await getKbRuntime().tenantStore.getTenantsForUser(uid(req));
  if (!tenants.length) {
    res.status(403).json({ error: "No approved tenant jurisdiction is associated with this account" });
    return undefined;
  }
  return tenants;
}

onboardingRouter.get("/tenant/assist-requests", authenticate, async (req, res, next) => {
  try {
    const tenants = await requireEffectiveTenants(req, res);
    if (!tenants) return;
    const district = req.query.district ? String(req.query.district).trim() : undefined;
    if (district && !tenants.some((tenant) => tenantCoversRegion(tenant, district))) {
      res.status(403).json({ error: `Your tenant does not serve ${district}` });
      return;
    }
    const pending = await rt().onboarding.listAssistRequests({ status: "pending" });
    res.json(pending.filter((assist) =>
      (!district || sameRegion(assist.district, district))
      && tenants.some((tenant) => tenantCoversRegion(tenant, assist.district, assist.upazila))));
  } catch (err) {
    next(err);
  }
});

/** Fulfil an assist request by filling the farmer's profile on their behalf. */
onboardingRouter.post("/tenant/assist-requests/:id/fulfill", authenticate, async (req, res, next) => {
  try {
    const tenants = await requireEffectiveTenants(req, res);
    if (!tenants) return;
    const assist = await rt().onboarding.getAssistRequest(String(req.params.id));
    if (!assist) {
      res.status(404).json({ error: "Assist request not found" });
      return;
    }
    const b = req.body as Record<string, unknown>;
    const eligibleTenants = tenants.filter((tenant) => tenantCoversRegion(tenant, assist.district, assist.upazila));
    const requestedTenantSlug = typeof b.tenantSlug === "string" ? b.tenantSlug.trim() : undefined;
    const selectedTenant = requestedTenantSlug
      ? eligibleTenants.find((tenant) => tenant.slug === requestedTenantSlug)
      : eligibleTenants[0];
    if (!selectedTenant) {
      res.status(403).json({ error: `This request belongs to tenants serving ${assist.district}` });
      return;
    }
    const claimed = await rt().onboarding.claimAssistRequest(assist.id, selectedTenant.slug, uid(req));
    if (!claimed) {
      res.status(409).json({ error: "This request was already claimed or completed by another regional tenant" });
      return;
    }
    const saved = await rt().onboarding.upsertOnboarding({
      userId: assist.userId,
      filledBy: "tenant",
      filledByUserId: uid(req),
      ...readProfileFields(b),
      district: assist.district,
      upazila: assist.upazila,
      fullName: (typeof b.fullName === "string" ? b.fullName : undefined) ?? assist.fullName,
      phone: (typeof b.phone === "string" ? b.phone : undefined) ?? assist.phone,
    });
    await rt().onboarding.fulfillAssistRequest(assist.id);
    res.json({ ok: true, tenantSlug: selectedTenant.slug, onboarding: saved });
  } catch (err) {
    next(err);
  }
});

async function tenantsForRegion(district?: string, upazila?: string): Promise<TenantRecord[]> {
  if (!district?.trim()) return [];
  return getKbRuntime().tenantStore.listTenantsForDistrict(district, upazila);
}

function tenantCoversRegion(tenant: TenantContextRecord, district: string, upazila?: string): boolean {
  return tenant.jurisdictions.some((jurisdiction) =>
    sameRegion(jurisdiction.district, district)
    && (!jurisdiction.upazila || Boolean(upazila && sameRegion(jurisdiction.upazila, upazila))));
}

function sameRegion(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();
}
