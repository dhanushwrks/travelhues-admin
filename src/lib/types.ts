export const spotTypes = [
  "stay",
  "food",
  "activity",
  "sightseeing",
  "shop",
] as const;

export type SpotType = (typeof spotTypes)[number];

export type SpotCatalogItem = {
  slug: string;
  label: string;
  kinds: string[];
};

export type Spot = {
  id: string;
  type: SpotType;
  title: string;
  description: string;
  images: string[];
  lat: number;
  lng: number;
  address: string;
  avgMinutes: number;
  avgCostThb: number;
  tags: string[];
};

export type NoteBlock = { kind: "note"; body: string };
export type SpotBlock = { kind: "spot"; spotId: string; body: string };
export type Block = NoteBlock | SpotBlock;

export type Day = { title: string; blocks: Block[] };

export type Itinerary = {
  slug: string;
  title: string;
  summary: string;
  coverUrl: string;
  days: Day[];
};

export type Creator = {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
};

export type Destination = {
  name: string;
  country: string;
  lat: number;
  lng: number;
};

export type Story = {
  slug: string;
  title: string;
  summary: string;
  coverUrl: string;
  destination: Destination;
  creator: Creator;
  spots: Spot[];
  itineraries: Itinerary[];
};

export type Settings = {
  app: {
    name: string;
    tagline: string;
    publicUrl: string;
    mapsEnabled: boolean;
    enabledCountries: string[];
    instagramUrl: string;
    linkedinUrl: string;
    youtubeUrl: string;
    termsUrl: string;
    policiesUrl: string;
  };
  api: {
    corsOrigins: string[];
    contentPublished: boolean;
  };
};

export type WaitlistRequest = {
  id: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
  /** Partly hidden. */
  name: string;
  country: string;
  /** Hidden. */
  dateOfBirth: string;
  socials: { platform: string; url: string }[];
  handle: string;
  bio: string;
  hobbies: string[];
  countriesTraveled: string[];
};

/** A creator a traveller told us about. */
export type CreatorReferral = {
  id: string;
  name: string;
  platform: string;
  url: string;
  note: string;
  status: "new" | "contacted" | "declined";
  /** `applied` and `joined` are found by matching their profile link. */
  stage: "sent" | "contacted" | "applied" | "joined" | "closed";
  /** How many travellers named the same creator. */
  times: number;
  by: string;
  createdAt: string;
};

/** The address is partly hidden. */
export type InviteMail = { to: string; state: "sent" | "failed" | "off"; problem: string; sends: number; sentAt: string | null };

/** Name, phone and email are partly hidden. */
export type CallbackRequest = {
  id: string;
  name: string;
  phone: string;
  email: string;
  day: string;
  slot: "morning" | "afternoon" | "evening";
  timeZone: string;
  hasNote: boolean;
  invited: boolean;
  status: "new" | "called" | "closed";
  createdAt: string;
};

/** What we know of a creator's account elsewhere. `connected`: they signed in there, so it is theirs. */
export type Channel = { platform: "instagram" | "youtube"; handle: string; name: string; followers: number | null; posts: number | null; likes: number | null; connected: boolean };

/** Someone who set up a creator page from an invite. Hidden from travellers until approved. */
export type Application = {
  id: string;
  status: "pending" | "approved" | "declined";
  at: string;
  decidedAt: string | null;
  reason: string;
  emailChecked: boolean;
  offers: string[];
  channels: Channel[];
  username: string;
  name: string;
  country: string;
  bio: string;
  socials: { platform: string; url: string }[];
  email: string;
  /** Live ones, hidden until approved. */
  trips: number;
};

/** What an admin can fill in for a creator with their invite. */
/** What inviting creators needs. `missing` holds the names of server settings, never values. */
export type CreatorSetup = {
  siteUrl: string;
  email: { missing: string[]; from: string };
  instagram: { missing: string[]; returnUrl: string; wrongReturnUrl: boolean };
  youtube: { missing: string[] };
};

export type InviteInput = { expiresInDays: number; email?: string; name?: string; country?: string; instagram?: string; youtube?: string };

export type CreatorInvite = {
  token: string;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  waitlistId: string | null;
  url?: string;
  /** Missing from a server without invite emails; null when it was only a link. */
  mail?: InviteMail | null;
};

export type StoryDraft = {
  slug: string;
  title: string;
  summary: string;
  coverUrl: string;
  destination: Destination;
  creator: Creator;
};

export const flightDealOrigins = ["BLR", "BOM", "HYD", "DEL", "MAA"] as const;

export type FlightDealStatus = "draft" | "published" | "archived";

export type FlightDeal = {
  id: string;
  originIata: string;
  destinationIata: string;
  destinationCity: string;
  destinationCountry: string;
  departureDate: string;
  returnDate: string;
  priceInr: number;
  currency: string;
  affiliateUrl: string;
  affiliatePartner: string;
  headline: string;
  subtitle: string;
  badge: string;
  storyCreatorUsername: string;
  storySlug: string;
  featuredItinerarySlug: string;
  featuredSpotIds: string[];
  status: FlightDealStatus;
  validFrom: string;
  validUntil: string;
  priority: number;
  externalId: string;
  createdAt: string;
  updatedAt: string;
};

export type FlightDealImportResult = {
  created: number;
  updated: number;
  errors: { row: number; message: string }[];
};

export type FlightDealStorySuggestion = {
  storySlug: string;
  storyCreatorUsername: string;
  title: string;
  destination: string;
  country: string;
};

export type HueAdStatus = "draft" | "published" | "archived";

export type HueAd = {
  id: string;
  partnerName: string;
  partnerAvatarUrl: string;
  category: string;
  headline: string;
  body: string;
  imageUrl: string;
  videoUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  status: HueAdStatus;
  priority: number;
  externalId: string;
  createdAt: string;
  updatedAt: string;
};

export type ListingKind = "stay" | "activity";

export type Listing = {
  id: string;
  kind: ListingKind;
  title: string;
  summary: string;
  imageUrl: string;
  partnerName: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  priceInr: number;
  priceUnit: "night" | "person";
  rating: number;
  reviewCount: number;
  tags: string[];
  affiliateUrl: string;
  subIdParam: string;
  status: HueAdStatus;
  priority: number;
  externalId: string;
  createdAt: string;
  updatedAt: string;
};

export type ListingAnalytics = {
  impressions: number;
  clicks: number;
  ctr: number;
  listings: {
    listingId: string;
    title: string;
    kind: ListingKind;
    impressions: number;
    clicks: number;
    ctr: number;
  }[];
};

export type CommissionState = "pending" | "confirmed" | "cancelled";

export type CommissionTotal = {
  currency: string;
  bookings: number;
  pending: number;
  confirmed: number;
  cancelled: number;
};

export type PartnerOverview = {
  since: string;
  days: number;
  partners: {
    key: string;
    name: string;
    verticals: string[];
    connected: boolean;
    /** Names of the server settings that connect it. */
    settings: string[];
    clicks: number;
    commissions: CommissionTotal[];
  }[];
  surfaces: { surface: string; clicks: number }[];
};

export type CommissionRow = {
  bookingRef: string;
  clickRef: string;
  status: string;
  amount: string;
  currency: string;
  bookedOn: string;
};

export type PartnerCommission = {
  id: string;
  partnerName: string;
  bookingRef: string;
  clickRef: string;
  status: CommissionState;
  amount: number;
  currency: string;
  bookedOn: string | null;
};

export type CommissionImportResult = {
  created: number;
  updated: number;
  matched: number;
  errors: { row: number; message: string }[];
};

export type DeskOverview = {
  travellers: number;
  creators: number;
  suspended: number;
  plans: { total: number; week: number; month: number; shared: number; daily: { day: string; count: number }[] };
  waiting: number;
  /** Missing from a server without callback requests. */
  calls?: number;
  /** Whether the server can send email. Missing from an older server. */
  emailOn?: boolean;
  /** New creators to approve. Missing from a server without approvals. */
  applications?: number;
  topPlaces: { name: string; count: number }[];
  creatorTrips: number;
  takenDown: number;
  /** Countries whose entry rules need another look. */
  rulesDue: string[];
  ai: { asks: number; people: number; paused: boolean };
  owed: number;
};

/** Why an admin turned something off. */
export type OffMark = { reason: string; at: string } | null;

export type DeskPerson = {
  id: string;
  /** Partly hidden for travellers. Creators publish theirs. */
  username: string;
  name: string;
  /** Partly hidden. */
  email: string;
  creator: boolean;
  country: string;
  plans: number;
  trips: number;
  followerBand: string | null;
  /** `endsAt` null: until it is taken back. Missing from servers before Pro. */
  pro?: { endsAt: string | null } | null;
  switchedOff: boolean;
  suspended: OffMark;
};

/** One account in full, for someone who gave a reason. */
export type PersonDetails = {
  name: string;
  username: string;
  email: string;
  dateOfBirth: string;
  country: string;
  homeAirport: string;
};

export type ContentKind = "trips" | "groups" | "products";

export type ContentRow = {
  id: string;
  title: string;
  by: string;
  note: string;
  url?: string;
  status: string;
  featured: boolean;
  takenDown: OffMark;
};

export type DeskContent = Record<ContentKind, ContentRow[]>;

/** A creator's trip that can show on app.travelhues.in. */
export type WebsiteTrip = {
  id: string;
  title: string;
  by: string;
  note: string;
  /** Made in the app, or part of a story. */
  from: "app" | "story";
  on: boolean;
  /** Why it cannot show. Empty when it can. */
  problem: string;
};

export type TripCost = {
  country: string;
  days: number;
  /** Budget, Comfort, Luxury. */
  perDay: number[];
  totals: number[];
  ours: number[];
  changed: boolean;
};

export type EntryRuleCheck = {
  country: string;
  headline: string;
  summary: string;
  written: boolean;
  checkedOn: string | null;
  due: boolean;
  sources: { label: string; url: string }[];
};

export type AiLimits = {
  memberAsks: number;
  guestAsks: number;
  memberGuides: number;
  guestGuides: number;
  paused: boolean;
};

export type AiDesk = {
  limits: AiLimits;
  changed: boolean;
  today: { asks: number; guides: number; people: number; guests: number; top: { username: string; asks: number }[] };
};

export type CommerceSettings = { platformFeePercent: number; platformFeeBps: number; paymentProvider: string; paymentsOpen: boolean };

export type PriceBand = { kind: string; followerBand: string; lowInr: number; highInr: number };

export type PayoutDesk = {
  due: { username: string; orders: number; amount: number }[];
  recorded: { id: string; username: string; orders: number; amount: number; status: string; createdAt: string }[];
};

export type HistoryLine = { at: string; text: string };

/** A creator's short video. The app's Home plays it and a tap opens its trip. */
export type TripVideo = {
  id: string;
  source: "upload" | "youtube" | "instagram";
  /** A path on the API for uploads, a full address for links. */
  url: string;
  /** A picture of it, or empty. */
  poster: string;
  caption: string;
  /** Made by TravelHues for a sample creator. */
  sample: boolean;
  hidden: boolean;
  promoted: boolean;
  /** Not hidden, and its trip is published. */
  showing: boolean;
  plays: number;
  opens: number;
  by: string;
  trip: { id: string; title: string } | null;
  createdAt: string;
};

export type GuideLine = { title: string; text: string; when?: string; mode?: string; source: { label: string; url: string } };

export type MonthGuide = {
  id: string;
  place: string;
  country: string;
  reason: string;
  summary: string;
  position: number;
  /** `writing`: chosen, not written yet. `review`: too thin to show unasked. */
  status: "writing" | "live" | "review" | "hidden";
  writtenAt: string | null;
  data: {
    why: GuideLine[];
    know: GuideLine[];
    ease: { level: string; text: string; source: GuideLine["source"] } | null;
    arriving: GuideLine[];
    around: GuideLine[];
    festivals: GuideLine[];
    food: GuideLine[];
    scams: GuideLine[];
    safety: GuideLine[];
    points: { name: string }[];
    trending: { name: string; growth: number }[];
  } | null;
};

export type MonthGuides = {
  /** The server setting that lets it run every week. */
  on: boolean;
  running: boolean;
  /** Why the last run stopped, or empty. */
  problem: string;
  month: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  guides: MonthGuide[];
};
