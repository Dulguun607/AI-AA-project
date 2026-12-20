export type Currency = "MNT" | "USD";
export type BillingCycle = "monthly" | "yearly";
export type Confidence = "high" | "medium" | "low";
export type SubStatus = "pending" | "active" | "cancelled" | "dismissed";
export type RiskLevel = "red" | "yellow" | "white";
export type AccountStatus = "active" | "forgotten" | "dismissed";

export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string | null;
  refreshToken: string; // ШИФРЛЭГДСЭН
  reminderDays: number;
  createdAt: string;
  lastLoginAt: string | null;
  householdPeerId: string | null; // FR-29
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  amount: number | null;
  currency: Currency | null;
  billingCycle: BillingCycle | null;
  nextPaymentDate: string | null; // YYYY-MM-DD
  isTrial: boolean;
  trialEndDate: string | null;
  cardLast4: string | null; // ЗӨВХӨН 4 орон (BR-09)
  source: "gmail" | "manual";
  confidence: Confidence | null;
  status: SubStatus;
  sourceEmailId: string | null;
  startedAt: string | null; // анх илэрсэн баримт (FR-27)
  zombieDismissed: boolean; // BR-30
  createdAt: string;
}

export type HouseholdRole = "owner" | "member";
export interface HouseholdMember {
  householdId: string;
  userId: string;
  role: HouseholdRole;
  joinedAt: string;
}

export type InviteStatus = "pending" | "accepted" | "declined" | "revoked";
export interface HouseholdInvite {
  id: string;
  inviterId: string;
  inviteeEmail: string;
  tokenHash: string;
  status: InviteStatus;
  createdAt: string;
  expiresAt: string;
  respondedAt: string | null;
  acceptedBy: string | null;
}

/** /api/family/members */
export interface FamilyMembersResponse {
  me: string;
  household: {
    members: { userId: string; email: string; role: HouseholdRole; isMe: boolean; joinedAt: string }[];
    isOwner: boolean;
    maxMembers: number;
  } | null;
  outgoing: { id: string; email: string; createdAt: string; expiresAt: string }[];
  incoming: { id: string; inviterEmail: string; createdAt: string; expiresAt: string }[];
  canInvite: boolean;
  maxMembers: number;
  mailConfigured: boolean;
}

export type NewSubscription = Omit<Subscription, "id" | "createdAt" | "userId">;

export interface Account {
  id: string;
  userId: string;
  serviceName: string | null;
  domain: string;
  firstSeenAt: string | null;
  lastEmailAt: string | null;
  isActive: boolean;
  subscriptionId: string | null;
  riskLevel: RiskLevel | null;
  status: AccountStatus;
  category: string | null;
}

export type NewAccount = Pick<Account, "serviceName" | "domain" | "firstSeenAt" | "lastEmailAt" | "isActive" | "status" | "category">;

export interface Breach {
  id: string; // HIBP "Name"
  title?: string;
  domain: string | null;
  breachDate: string | null;
  addedDate: string | null;
  pwnCount: number | null;
  dataClasses: string[];
}

/** /api/subscriptions хариу (UI_MODULE_SPEC §4) */
export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number | null;
  currency: Currency | null;
  amountMnt: number | null;
  billingCycle: BillingCycle | null;
  nextPaymentDate: string | null;
  status: SubStatus;
  confidence: Confidence | null;
  isTrial: boolean;
  source: "gmail" | "manual";
  cancelUrl: string | null;
  startedAt: string | null; // анх илэрсэн баримт — зардлын түүхийн тоймд
  category: string | null; // services.json-ийн ангилал
}

/** BR-30 — идэвхтэй төлбөр + 6+ сар имэйлгүй */
export interface ZombieItem {
  id: string;
  name: string;
  amount: number | null;
  currency: Currency | null;
  amountMnt: number | null;
  billingCycle: BillingCycle | null;
  monthsQuiet: number;
  cancelUrl: string;
}

export interface SubscriptionsResponse {
  monthlyTotal: number;
  yearlyTotal: number;
  usdMonthly: number; // нийт дүнгийн USD-ээс хөрвүүлсэн хэсэг (эх валютаар)
  activeCount: number;
  rate: { usdMnt: number; asOf: string };
  items: SubscriptionItem[];
  zombies: ZombieItem[];
}

/** §9 — /api/timeline */
export interface TimelineYear {
  year: number;
  count: number;
  names: string[];
  abandoned: number;
  monthlySpendMnt: number; // тухайн жилийн эцэст идэвхтэй байсан захиалгын сарын дүн (одоогийн үнээр)
  firstSubscription: { name: string; monthlyMnt: number } | null;
  isPeak: boolean;
}
export interface TimelineResponse {
  firstYear: number | null;
  totalAccounts: number;
  earliest: { name: string; date: string } | null;
  estTotalMnt: number | null; // started_at огт байхгүй бол null → блок нуугдана
  includedCount: number;
  excludedCount: number; // started_at эсвэл дүн тодорхойгүй
  pendingCount: number; // баталгаажуулаагүй — тооцоонд ороогүй
  years: TimelineYear[];
}

/** §10 — /api/legacy. BR-28: token, нууц үг, хэш, картын 4 орон ОРОХГҮЙ */
export interface LegacyResponse {
  owner: string;
  generatedAt: string;
  rate: { usdMnt: number; asOf: string };
  monthlyTotal: number;
  yearlyTotal: number;
  subscriptions: { name: string; amount: number | null; currency: Currency | null; amountMnt: number | null; billingCycle: BillingCycle | null; nextPaymentDate: string | null; cancelUrl: string | null }[];
  accounts: { name: string; domain: string; firstSeenAt: string | null; lastEmailAt: string | null; isActive: boolean; forgotten: boolean; deleteUrl: string }[];
  breachedCount: number;
  breachedWithPayment: number;
}

/** §11 — /api/family. BR-29: зөвхөн ТАНЫ төлдөг, өөр гишүүн бас төлдөг үйлчилгээний нэр ба дүн */
export interface FamilyMoney {
  amount: number | null;
  currency: Currency | null;
  billingCycle: BillingCycle | null;
  monthlyMnt: number;
}
export interface FamilyItem {
  name: string;
  payers: { label: string; isMe: boolean; money: FamilyMoney }[];
  familyLabel?: string;
  familyPriceMnt?: number; // нэг багцын үнэ
  plans?: number; // гишүүдийн тоо багцын хязгаараас их бол хэдэн багц хэрэгтэй
  savingMnt?: number;
}
export interface FamilyResponse {
  memberCount: number;
  totalSavingMnt: number;
  items: FamilyItem[];
}

/** /api/footprint хариу (UI_MODULE_SPEC §5) */
export interface RiskItem {
  id: string;
  serviceName: string;
  domain: string;
  riskLevel: RiskLevel;
  breachName: string | null;
  breachDate: string | null;
  dataClasses: string[];
  isActive: boolean;
  hasActiveSub: boolean;
  subAmount: number | null;
  subCurrency: Currency | null;
  subAmountMnt: number | null;
  subCycle: BillingCycle | null;
  lastEmailAt: string | null;
  firstSeenAt: string | null;
  actionUrl: string | null;
}

export interface FootprintResponse {
  total: number;
  active: number;
  inactive: number;
  breachCatalog: "ok" | "unavailable";
  breachCachedAt: string | null;
  risks: RiskItem[]; // red, yellow, white бүгд — white-ийг UI нуух
  forgotten: { id: string; serviceName: string; domain: string; lastEmailAt: string | null; deleteUrl: string }[];
}

export type ScanStream = "subs" | "accounts";
export type ScanEvent =
  | { type: "progress"; stream: ScanStream; state: "pending" | "running" | "done" | "error"; found: number; processed: number; total: number }
  | { type: "done"; subs: number; accounts: number; partial: boolean }
  | { type: "fatal"; code: "rate_limit" | "token" | "unauthorized" | "unknown"; message: string };
