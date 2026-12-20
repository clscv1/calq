export type Country = {
  code: string;
  name: string;
};

export const COUNTRIES: Country[] = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "KR", name: "South Korea" },
  { code: "JP", name: "Japan" },
  { code: "BR", name: "Brazil" },
  { code: "DE", name: "Germany" },
  { code: "GB", name: "United Kingdom" },
  { code: "FR", name: "France" },
  { code: "NG", name: "Nigeria" },
  { code: "ID", name: "Indonesia" },
  { code: "MX", name: "Mexico" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "EG", name: "Egypt" },
  { code: "TR", name: "Turkey" },
  { code: "VN", name: "Vietnam" },
  { code: "PH", name: "Philippines" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "PL", name: "Poland" },
  { code: "AR", name: "Argentina" },
  { code: "KE", name: "Kenya" },
  { code: "SE", name: "Sweden" },
  { code: "NL", name: "Netherlands" },
  { code: "SG", name: "Singapore" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "TH", name: "Thailand" },
  { code: "CO", name: "Colombia" },
  { code: "PK", name: "Pakistan" },
  { code: "BD", name: "Bangladesh" },
  { code: "CN", name: "China" },
  { code: "ZA", name: "South Africa" },
  { code: "PT", name: "Portugal" },
  { code: "RO", name: "Romania" },
  { code: "UA", name: "Ukraine" },
  { code: "GH", name: "Ghana" },
];

export const COUNTRY_BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export const TZ_TO_COUNTRY: Record<string, string> = {
  "Asia/Calcutta": "IN",
  "Asia/Kolkata": "IN",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "Asia/Seoul": "KR",
  "Asia/Tokyo": "JP",
  "America/Sao_Paulo": "BR",
  "Europe/Berlin": "DE",
  "Europe/London": "GB",
  "Europe/Paris": "FR",
  "Africa/Lagos": "NG",
  "Asia/Jakarta": "ID",
  "America/Mexico_City": "MX",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "Australia/Melbourne": "AU",
  "Australia/Sydney": "AU",
  "Africa/Cairo": "EG",
  "Europe/Istanbul": "TR",
  "Asia/Ho_Chi_Minh": "VN",
  "Asia/Manila": "PH",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Warsaw": "PL",
  "America/Argentina/Buenos_Aires": "AR",
  "Africa/Nairobi": "KE",
  "Europe/Stockholm": "SE",
  "Europe/Amsterdam": "NL",
  "Asia/Singapore": "SG",
  "Asia/Dubai": "AE",
  "Asia/Bangkok": "TH",
  "America/Bogota": "CO",
  "Asia/Karachi": "PK",
  "Asia/Dhaka": "BD",
  "Asia/Shanghai": "CN",
  "Africa/Johannesburg": "ZA",
  "Europe/Lisbon": "PT",
  "Europe/Bucharest": "RO",
  "Europe/Kyiv": "UA",
  "Africa/Accra": "GH",
};

export function flagEmoji(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export function guessCountryCode() {
  if (typeof Intl === "undefined") return "IN";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return TZ_TO_COUNTRY[tz] ?? "US";
}
