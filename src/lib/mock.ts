import "server-only";
// MOCK горимын өгөгдөл. Demo дээр mock гэдгийг нуухгүй (DEV_SPEC §14).

import { isActiveAccount } from "./detect/rules";
import { serviceByDomain } from "./services";
import type { Breach, NewAccount, NewSubscription } from "./types";

export const MOCK_GOOGLE_ID = "mock-google-id";
export const MOCK_EMAIL = "demo.ulmur@gmail.com";
export const MOCK_PEER_GOOGLE_ID = "mock-google-id-2";
export const MOCK_PEER_EMAIL = "demo.ulmur2@gmail.com";

const today = () => new Date();
const daysAgo = (n: number) => new Date(today().getTime() - n * 86_400_000).toISOString().slice(0, 10);
const daysAhead = (n: number) => new Date(today().getTime() + n * 86_400_000).toISOString().slice(0, 10);

// [нэр, дүн, валют, мөчлөг, дараагийн төлбөр хэд хоногийн дараа, итгэл, картын 4 орон, эхэлсэн огноо]
type SubSeed = [string, number, "MNT" | "USD", "monthly" | "yearly", number, "high" | "medium" | "low", string | null, string | null];
const SUBS: SubSeed[] = [
  ["Netflix", 9900, "MNT", "monthly", 17, "high", "4821", "2019-07-02"],
  ["Spotify", 24900, "MNT", "monthly", 9, "high", "4821", "2020-03-01"], // BR-30 зомби: 8 сар имэйлгүй
  ["Adobe", 22.99, "USD", "monthly", 24, "low", null, "2021-04-15"],
  ["Canva", 9900, "MNT", "monthly", 5, "high", "4821", "2021-09-01"],
  ["Dropbox", 11.99, "USD", "monthly", 12, "high", "7710", "2020-05-20"],
  ["ChatGPT", 20, "USD", "monthly", 3, "high", "7710", "2023-03-10"],
  ["YouTube Premium", 14900, "MNT", "monthly", 21, "medium", null, "2021-02-01"],
  ["Google One", 1.99, "USD", "monthly", 28, "high", null, "2020-02-05"],
  ["Duolingo", 83.99, "USD", "yearly", 140, "medium", null, "2022-02-01"],
  ["Notion", 10, "USD", "monthly", 7, "low", null, "2026-02-01"],
  ["GitHub", 4, "USD", "monthly", 15, "medium", null, null], // эхлэх огноо тодорхойгүй → тооцоонд орохгүй (TC-38)
  ["Apple", 2.99, "USD", "monthly", 2, "high", null, "2021-03-01"],
];

export function mockSubscriptions(): NewSubscription[] {
  return SUBS.map(([name, amount, currency, cycle, inDays, confidence, last4, startedAt]) => ({
    name, amount, currency, billingCycle: cycle, nextPaymentDate: daysAhead(inDays),
    isTrial: false, trialEndDate: null, cardLast4: last4, source: "gmail", confidence,
    status: "pending", sourceEmailId: `mock-${name}`, startedAt, zombieDismissed: false,
  }));
}

/** §11 — гэр бүлийн 2 дахь demo акаунтын захиалга. Давхцаагүй (Disney+, Coursera) нь харагдах ЁСГҮЙ (TC-41). */
export function mockPeerSubscriptions(): NewSubscription[] {
  const seeds: [string, number, "MNT" | "USD"][] = [
    ["Spotify", 24900, "MNT"], ["Netflix", 9900, "MNT"], ["Dropbox", 11.99, "USD"],
    ["Disney+", 7.99, "USD"], ["Coursera Plus", 59, "USD"],
  ];
  return seeds.map(([name, amount, currency]) => ({
    name, amount, currency, billingCycle: "monthly", nextPaymentDate: daysAhead(10),
    isTrial: false, trialEndDate: null, cardLast4: null, source: "gmail", confidence: "high",
    status: "active", sourceEmailId: null, startedAt: "2022-01-01", zombieDismissed: false,
  }));
}

// [домэйн, нэр, анх бүртгэгдсэн огноо, сүүлийн имэйлээс хойш хоног]
// Жилээр: 2019:2 · 2020:8 · 2021:13 · 2022:7 · 2023:9 · 2024:4 · 2025:2 · 2026:2 = 47
type AccSeed = [string, string, string, number];
const ACCOUNTS: AccSeed[] = [
  // идэвхтэй (сүүлийн 12 сард имэйл ирсэн) — 16
  ["canva.com", "Canva", "2019-03-11", 3], ["netflix.com", "Netflix", "2019-06-02", 12],
  ["spotify.com", "Spotify", "2020-02-14", 245], ["dropbox.com", "Dropbox", "2020-04-20", 10],
  ["google.com", "Google One", "2020-01-05", 1], ["github.com", "GitHub", "2020-09-01", 30],
  ["youtube.com", "YouTube Premium", "2021-01-10", 7], ["apple.com", "Apple", "2021-02-01", 25],
  ["adobe.com", "Adobe", "2021-03-15", 60], ["slack.com", "Slack", "2021-06-01", 300],
  ["duolingo.com", "Duolingo", "2022-01-20", 90], ["openai.com", "ChatGPT", "2023-02-10", 15],
  ["figma.com", "Figma", "2025-02-01", 120], ["airbnb.com", "Airbnb", "2025-06-01", 330],
  ["notion.so", "Notion", "2026-01-10", 40], ["zoom.us", "Zoom", "2026-02-01", 200],
  // идэвхгүй (12+ сар) — 31
  ["linkedin.com", "LinkedIn", "2020-03-01", 1100], ["pinterest.com", "Pinterest", "2020-05-10", 1020],
  ["tumblr.com", "Tumblr", "2020-07-07", 1050], ["medium.com", "Medium", "2020-11-02", 1130],
  ["myfitnesspal.com", "MyFitnessPal", "2021-01-20", 900], ["dailymotion.com", "Dailymotion", "2021-02-11", 1000],
  ["last.fm", "Last.fm", "2021-03-03", 980], ["evernote.com", "Evernote", "2021-04-04", 1000],
  ["quora.com", "Quora", "2021-05-05", 950], ["8tracks.com", "8tracks", "2021-06-06", 1060],
  ["wattpad.com", "Wattpad", "2021-07-07", 1010], ["vk.com", "VK", "2021-08-08", 920],
  ["houzz.com", "Houzz", "2021-09-09", 880],
  ["imgur.com", "Imgur", "2022-01-11", 870], ["kickstarter.com", "Kickstarter", "2022-02-12", 800],
  ["chess.com", "Chess.com", "2022-03-13", 760], ["deezer.com", "Deezer", "2022-04-14", 760],
  ["coursera.org", "Coursera", "2022-05-15", 700], ["udemy.com", "Udemy", "2022-06-16", 640],
  ["trello.com", "Trello", "2023-01-17", 600], ["booking.com", "Booking.com", "2023-02-18", 560],
  ["agoda.com", "Agoda", "2023-03-19", 520], ["aliexpress.com", "AliExpress", "2023-04-20", 480],
  ["ebay.com", "eBay", "2023-05-21", 470], ["etsy.com", "Etsy", "2023-06-22", 460],
  ["tiktok.com", "TikTok", "2023-07-23", 450], ["twitch.tv", "Twitch", "2023-08-24", 440],
  ["discord.com", "Discord", "2024-01-25", 430], ["reddit.com", "Reddit", "2024-02-26", 420],
  ["grammarly.com", "Grammarly", "2024-03-27", 410], ["shein.com", "SHEIN", "2024-04-28", 405],
];

export function mockAccounts(): NewAccount[] {
  return ACCOUNTS.map(([domain, serviceName, firstSeenAt, last]) => ({
    domain, serviceName, firstSeenAt, lastEmailAt: daysAgo(last),
    isActive: isActiveAccount(daysAgo(last)), status: "active", category: serviceByDomain(domain)?.category ?? null,
  }));
}

/** HIBP руу хүрч чадахгүй үед mock горимд л ашиглана. Бодит HIBP өгөгдлийн хялбаршуулсан хуулбар. */
export const MOCK_BREACHES: Breach[] = [
  { id: "Canva", title: "Canva", domain: "canva.com", breachDate: "2019-05-24", addedDate: "2019-08-09", pwnCount: 137272116, dataClasses: ["Email addresses", "Geographic locations", "Names", "Passwords", "Usernames"] },
  { id: "Dropbox", title: "Dropbox", domain: "dropbox.com", breachDate: "2012-07-01", addedDate: "2016-08-31", pwnCount: 68648009, dataClasses: ["Email addresses", "Passwords"] },
  { id: "LinkedInScrape", title: "LinkedIn Scraped Data", domain: "linkedin.com", breachDate: "2021-04-08", addedDate: "2021-10-02", pwnCount: 125698496, dataClasses: ["Education levels", "Email addresses", "Genders", "Geographic locations", "Job titles", "Names", "Social media profiles"] },
  { id: "Adobe", title: "Adobe", domain: "adobe.com", breachDate: "2013-10-04", addedDate: "2013-12-04", pwnCount: 152445165, dataClasses: ["Email addresses", "Password hints", "Passwords", "Usernames"] },
  { id: "MyFitnessPal", title: "MyFitnessPal", domain: "myfitnesspal.com", breachDate: "2018-02-01", addedDate: "2019-02-21", pwnCount: 143606147, dataClasses: ["Email addresses", "IP addresses", "Passwords", "Usernames"] },
  { id: "Tumblr", title: "Tumblr", domain: "tumblr.com", breachDate: "2013-02-28", addedDate: "2016-05-29", pwnCount: 65469298, dataClasses: ["Email addresses", "Passwords"] },
  { id: "Dailymotion", title: "Dailymotion", domain: "dailymotion.com", breachDate: "2016-10-20", addedDate: "2017-08-07", pwnCount: 85176234, dataClasses: ["Email addresses", "Passwords", "Usernames"] },
  { id: "Lastfm", title: "Last.fm", domain: "last.fm", breachDate: "2012-03-22", addedDate: "2016-09-20", pwnCount: 37217682, dataClasses: ["Email addresses", "Passwords", "Usernames", "Website activity"] },
  { id: "Imgur", title: "Imgur", domain: "imgur.com", breachDate: "2013-09-01", addedDate: "2017-11-25", pwnCount: 1755782, dataClasses: ["Email addresses", "Passwords"] },
  { id: "Kickstarter", title: "Kickstarter", domain: "kickstarter.com", breachDate: "2014-02-16", addedDate: "2017-10-19", pwnCount: 5789177, dataClasses: ["Email addresses", "Passwords"] },
  { id: "Duolingo", title: "Duolingo", domain: "duolingo.com", breachDate: "2023-01-24", addedDate: "2023-08-22", pwnCount: 2676696, dataClasses: ["Email addresses", "Names", "Phone numbers", "Social media profiles", "Spoken languages", "Usernames"] },
  { id: "Wattpad", title: "Wattpad", domain: "wattpad.com", breachDate: "2020-06-29", addedDate: "2020-07-19", pwnCount: 268765495, dataClasses: ["Bios", "Dates of birth", "Email addresses", "Genders", "Geographic locations", "IP addresses", "Names", "Passwords", "Social media profiles", "User website URLs", "Usernames"] },
  { id: "8tracks", title: "8tracks", domain: "8tracks.com", breachDate: "2017-06-27", addedDate: "2018-02-16", pwnCount: 7990619, dataClasses: ["Email addresses", "Passwords"] },
  { id: "Houzz", title: "Houzz", domain: "houzz.com", breachDate: "2018-05-23", addedDate: "2019-02-19", pwnCount: 48881308, dataClasses: ["Email addresses", "Geographic locations", "IP addresses", "Names", "Passwords", "Social media profiles", "Usernames"] },
  { id: "Chess", title: "Chess", domain: "chess.com", breachDate: "2023-11-08", addedDate: "2024-01-26", pwnCount: 827620, dataClasses: ["Email addresses", "Geographic locations", "Names", "Usernames"] },
];

