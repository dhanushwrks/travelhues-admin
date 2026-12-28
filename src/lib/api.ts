import type {
  AiDesk,
  Application,
  AiLimits,
  CommerceSettings,
  ContentKind,
  DeskContent,
  DeskOverview,
  DeskPerson,
  PersonDetails,
  EntryRuleCheck,
  HistoryLine,
  PayoutDesk,
  PriceBand,
  TripCost,
  CommissionImportResult,
  CommissionRow,
  CallbackRequest,
  CreatorInvite,
  CreatorSetup,
  InviteInput,
  InviteMail,
  CreatorReferral,
  FlightDeal,
  FlightDealImportResult,
  FlightDealStorySuggestion,
  HueAd,
  Itinerary,
  Listing,
  ListingAnalytics,
  MonthGuides,
  PartnerCommission,
  PartnerOverview,
  Settings,
  Spot,
  SpotCatalogItem,
  Story,
  StoryDraft,
  TripVideo,
  WaitlistRequest,
  WebsiteTrip,
} from "@/lib/types";

export const tokenKey = "travelhues-admin-token";

export const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://api.travelhues.in";
const base = apiBase;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function readToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(tokenKey);
}

export async function signIn(email: string, password: string) {
  const response = await fetch(`${base}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
  saveToken(((await response.json()) as { token: string }).token);
}

export function saveToken(token: string) {
  sessionStorage.setItem(tokenKey, token);
  window.dispatchEvent(new Event("admin-session"));
}

export function clearToken() {
  sessionStorage.removeItem(tokenKey);
  window.dispatchEvent(new Event("admin-session"));
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = readToken();
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (response.status === 401) {
    clearToken();
    throw new ApiError("Sign in again", 401);
  }
  if (!response.ok) {
    throw new ApiError(await errorMessage(response), response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function errorMessage(response: Response) {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(" ");
    if (body.message) return body.message;
  } catch {
    return response.statusText;
  }
  return response.statusText;
}

const send = (method: "POST" | "PUT", body: unknown = {}): RequestInit => ({ method, body: JSON.stringify(body) });

export const adminApi = {
  overview: () => api<DeskOverview>("/admin/desk"),
  people: (q: string, show: string) =>
    api<{ total: number; people: DeskPerson[] }>(`/admin/desk/people?${new URLSearchParams({ q, show })}`),
  suspend: (id: string, reason: string) => api<void>(`/admin/desk/people/${id}/suspend`, send("POST", { reason })),
  personalDetails: (id: string, reason: string) => api<PersonDetails>(`/admin/desk/people/${id}/unmask`, send("POST", { reason })),
  requestDetails: (id: string, reason: string) =>
    api<Pick<WaitlistRequest, "name" | "dateOfBirth">>(`/admin/desk/waitlist/${id}/unmask`, send("POST", { reason })),
  restore: (id: string) => api<void>(`/admin/desk/people/${id}/restore`, send("POST")),
  /** `days` null: until it is taken back. */
  givePro: (id: string, days: number | null) => api<void>(`/admin/desk/people/${id}/pro`, send("PUT", { days })),
  endPro: (id: string) => api<void>(`/admin/desk/people/${id}/pro`, { method: "DELETE" }),
  setFollowerBand: (id: string, followerBand: string) =>
    api<void>(`/admin/creators/${id}/follower-band`, send("PUT", { followerBand })),
  applications: () => api<Application[]>("/admin/desk/applications"),
  approve: (id: string) => api<{ applications: Application[]; emailed: boolean }>(`/admin/desk/applications/${id}/approve`, send("POST")),
  decline: (id: string, reason: string) => api<{ applications: Application[]; emailed: boolean }>(`/admin/desk/applications/${id}/decline`, send("POST", { reason })),
  content: () => api<DeskContent>("/admin/desk/content"),
  takeDown: (kind: ContentKind, id: string, reason: string) =>
    api<DeskContent>(`/admin/desk/content/${kind}/${id}/take-down`, send("POST", { reason })),
  putBack: (kind: ContentKind, id: string) => api<DeskContent>(`/admin/desk/content/${kind}/${id}/put-back`, send("POST")),
  feature: (id: string, on: boolean) => api<DeskContent>(`/admin/desk/content/trips/${id}/feature`, send("POST", { on })),
  websiteTrips: () => api<WebsiteTrip[]>("/admin/website-trips"),
  setWebsiteTrip: (id: string, on: boolean) => api<WebsiteTrip[]>("/admin/website-trips", send("POST", { id, on })),
  tripCosts: () => api<TripCost[]>("/admin/desk/costs"),
  saveTripCost: (country: string, perDay: number[] | null) =>
    api<TripCost[]>(`/admin/desk/costs/${encodeURIComponent(country)}`, send("PUT", { perDay })),
  entryRules: () => api<EntryRuleCheck[]>("/admin/desk/entry-rules"),
  ai: () => api<AiDesk>("/admin/desk/ai"),
  saveAi: (limits: AiLimits) => api<AiDesk>("/admin/desk/ai", send("PUT", limits)),
  payouts: () => api<PayoutDesk>("/admin/desk/payouts"),
  runPayouts: () => api<unknown[]>("/admin/payouts/run", send("POST")),
  commerce: () => api<CommerceSettings>("/admin/commerce/settings"),
  saveFee: (platformFeeBps: number) => api<CommerceSettings>("/admin/commerce/settings", send("PUT", { platformFeeBps })),
  priceBands: () => api<PriceBand[]>("/admin/price-bands"),
  savePriceBands: (bands: PriceBand[]) => api<PriceBand[]>("/admin/price-bands", send("PUT", bands)),
  history: () => api<HistoryLine[]>("/admin/desk/history"),
  settings: () => api<Settings>("/admin/settings"),
  saveSettings: (body: Settings) =>
    api<Settings>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  stories: () => api<Story[]>("/admin/stories"),
  story: (slug: string) => api<Story>(`/admin/stories/${slug}`),
  createStory: (body: StoryDraft) =>
    api<Story>("/admin/stories", { method: "POST", body: JSON.stringify(body) }),
  updateStory: (slug: string, body: StoryDraft) =>
    api<Story>(`/admin/stories/${slug}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteStory: (slug: string) =>
    api<void>(`/admin/stories/${slug}`, { method: "DELETE" }),
  createSpot: (slug: string, body: Spot) =>
    api<Spot>(`/admin/stories/${slug}/spots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateSpot: (slug: string, spotId: string, body: Spot) =>
    api<Spot>(`/admin/stories/${slug}/spots/${spotId}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteSpot: (slug: string, spotId: string) =>
    api<void>(`/admin/stories/${slug}/spots/${spotId}`, { method: "DELETE" }),
  createItinerary: (slug: string, body: Itinerary) =>
    api<Itinerary>(`/admin/stories/${slug}/itineraries`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateItinerary: (slug: string, itinerarySlug: string, body: Itinerary) =>
    api<Itinerary>(`/admin/stories/${slug}/itineraries/${itinerarySlug}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteItinerary: (slug: string, itinerarySlug: string) =>
    api<void>(`/admin/stories/${slug}/itineraries/${itinerarySlug}`, {
      method: "DELETE",
    }),
  waitlist: () => api<WaitlistRequest[]>("/admin/waitlist"),
  setWaitlistStatus: (id: string, status: "accepted" | "declined") =>
    api<WaitlistRequest>(`/admin/waitlist/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),
  referrals: () => api<CreatorReferral[]>("/admin/referrals"),
  setReferralStatus: (id: string, status: CreatorReferral["status"]) =>
    api<CreatorReferral[]>(`/admin/referrals/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),
  tripVideos: () => api<TripVideo[]>("/admin/trip-videos"),
  setTripVideo: (id: string, body: Partial<Pick<TripVideo, "hidden" | "promoted">>) =>
    api<TripVideo[]>(`/admin/trip-videos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  monthGuides: () => api<MonthGuides>("/admin/month-guides"),
  runMonthGuides: () => api<MonthGuides>("/admin/month-guides/run", { method: "POST" }),
  setMonthGuide: (id: string, status: "live" | "hidden") =>
    api<MonthGuides>(`/admin/month-guides/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  invites: () => api<CreatorInvite[]>("/admin/invites"),
  createInvite: (body: InviteInput & { waitlistId?: string }) =>
    api<CreatorInvite>("/admin/invites", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  sendInvite: (token: string, email: string) => api<InviteMail>(`/admin/invites/${token}/send`, send("POST", { email })),
  previewInvite: (name: string) => api<{ subject: string; html: string }>(`/admin/invite-mail/preview?${new URLSearchParams({ name })}`),
  creatorSetup: () => api<CreatorSetup>("/admin/creator-setup"),
  sendTestEmail: (email: string) => api<{ sent: boolean }>("/admin/creator-setup/test-email", send("POST", { email })),
  callbacks: () => api<CallbackRequest[]>("/admin/callback-requests"),
  setCallbackStatus: (id: string, status: CallbackRequest["status"]) => api<CallbackRequest[]>(`/admin/callback-requests/${id}/status`, send("POST", { status })),
  callbackDetails: (id: string, reason: string) =>
    api<{ name: string; phone: string; email: string; note: string }>(`/admin/callback-requests/${id}/unmask`, send("POST", { reason })),
  revokeInvite: (token: string) =>
    api<void>(`/admin/invites/${token}`, { method: "DELETE" }),
  spotCatalog: () => api<SpotCatalogItem[]>("/admin/spot-catalog"),
  saveSpotCatalog: (body: SpotCatalogItem[]) =>
    api<SpotCatalogItem[]>("/admin/spot-catalog", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  flightDeals: (query?: { origin?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (query?.origin) params.set("origin", query.origin);
    if (query?.status) params.set("status", query.status);
    const suffix = params.toString() ? `?${params}` : "";
    return api<FlightDeal[]>(`/admin/flight-deals${suffix}`);
  },
  createFlightDeal: (body: Partial<FlightDeal>) =>
    api<FlightDeal>("/admin/flight-deals", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateFlightDeal: (id: string, body: Partial<FlightDeal>) =>
    api<FlightDeal>(`/admin/flight-deals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  archiveFlightDeal: (id: string) =>
    api<FlightDeal>(`/admin/flight-deals/${id}/archive`, { method: "POST" }),
  importFlightDeals: (body: { rows?: Record<string, unknown>[]; csv?: string }) =>
    api<FlightDealImportResult>("/admin/flight-deals/import", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  hueAds: (status?: string) =>
    api<HueAd[]>(`/admin/hue-ads${status ? `?status=${status}` : ""}`),
  createHueAd: (body: Partial<HueAd>) =>
    api<HueAd>("/admin/hue-ads", { method: "POST", body: JSON.stringify(body) }),
  updateHueAd: (id: string, body: Partial<HueAd>) =>
    api<HueAd>(`/admin/hue-ads/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  archiveHueAd: (id: string) =>
    api<HueAd>(`/admin/hue-ads/${id}/archive`, { method: "POST" }),
  listings: (query?: { kind?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (query?.kind) params.set("kind", query.kind);
    if (query?.status) params.set("status", query.status);
    const text = params.toString();
    return api<Listing[]>(`/admin/listings${text ? `?${text}` : ""}`);
  },
  listingAnalytics: () => api<ListingAnalytics>("/admin/listings/analytics"),
  createListing: (body: Partial<Listing>) =>
    api<Listing>("/admin/listings", { method: "POST", body: JSON.stringify(body) }),
  updateListing: (id: string, body: Partial<Listing>) =>
    api<Listing>(`/admin/listings/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  archiveListing: (id: string) =>
    api<Listing>(`/admin/listings/${id}/archive`, { method: "POST" }),
  partners: (days: number) => api<PartnerOverview>(`/admin/partners?days=${days}`),
  commissions: () => api<PartnerCommission[]>("/admin/partners/commissions"),
  importCommissions: (body: { partner: string; rows: CommissionRow[] }) =>
    api<CommissionImportResult>("/admin/partners/commissions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  flightDealSuggestions: (destinationCity: string, country: string) => {
    const params = new URLSearchParams();
    if (destinationCity) params.set("destinationCity", destinationCity);
    if (country) params.set("country", country);
    const suffix = params.toString() ? `?${params}` : "";
    return api<FlightDealStorySuggestion[]>(`/admin/flight-deals/story-suggestions${suffix}`);
  },
};
