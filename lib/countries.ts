export type Country = {
  code: string;
  name: string;
  city: string;
  names: string[];
};

export const COUNTRIES: Country[] = [
  { code: "IN", name: "India", city: "Bengaluru", names: ["Aarav", "Priya", "Rohan", "Ananya", "Kabir", "Isha", "Vivaan", "Diya"] },
  { code: "US", name: "United States", city: "Austin", names: ["Maya", "Jordan", "Alex", "Taylor", "Riley", "Chris", "Sam", "Quinn"] },
  { code: "KR", name: "South Korea", city: "Seoul", names: ["Minjun", "Seoyeon", "Jisoo", "Hyunwoo", "Haneul", "Yuna"] },
  { code: "JP", name: "Japan", city: "Osaka", names: ["Kenji", "Aiko", "Haruto", "Yui", "Sora", "Hana"] },
  { code: "BR", name: "Brazil", city: "São Paulo", names: ["Lucas", "Ana", "Rafael", "Beatriz", "Mateus", "Luiza"] },
  { code: "DE", name: "Germany", city: "Berlin", names: ["Lukas", "Emma", "Jonas", "Mia", "Leon", "Greta"] },
  { code: "GB", name: "United Kingdom", city: "London", names: ["Oliver", "Amelia", "Harry", "Isla", "Noah", "Freya"] },
  { code: "FR", name: "France", city: "Lyon", names: ["Lea", "Hugo", "Chloe", "Louis", "Manon", "Nathan"] },
  { code: "NG", name: "Nigeria", city: "Lagos", names: ["Chioma", "Tunde", "Amara", "Emeka", "Zainab", "Chinedu"] },
  { code: "ID", name: "Indonesia", city: "Jakarta", names: ["Putri", "Budi", "Sari", "Andi", "Dewi", "Rizky"] },
  { code: "MX", name: "Mexico", city: "Mexico City", names: ["Sofia", "Diego", "Valentina", "Mateo", "Camila", "Santiago"] },
  { code: "CA", name: "Canada", city: "Toronto", names: ["Noah", "Emma", "Liam", "Avery", "Owen", "Chloe"] },
  { code: "AU", name: "Australia", city: "Melbourne", names: ["Jack", "Mia", "Cooper", "Zoe", "Lachlan", "Ruby"] },
  { code: "EG", name: "Egypt", city: "Cairo", names: ["Omar", "Yasmin", "Karim", "Nour", "Layla", "Hassan"] },
  { code: "TR", name: "Turkey", city: "Istanbul", names: ["Elif", "Mehmet", "Zeynep", "Can", "Defne", "Emir"] },
  { code: "VN", name: "Vietnam", city: "Hanoi", names: ["Linh", "Minh", "Hoa", "Duc", "Anh", "Trang"] },
  { code: "PH", name: "Philippines", city: "Manila", names: ["Ana", "Miguel", "Sofia", "Jose", "Gabriela", "Luis"] },
  { code: "ES", name: "Spain", city: "Madrid", names: ["Lucia", "Carlos", "Marta", "Javier", "Paula", "Diego"] },
  { code: "IT", name: "Italy", city: "Milan", names: ["Giulia", "Marco", "Sofia", "Luca", "Chiara", "Matteo"] },
  { code: "PL", name: "Poland", city: "Warsaw", names: ["Zofia", "Jakub", "Lena", "Adam", "Maja", "Kacper"] },
  { code: "AR", name: "Argentina", city: "Buenos Aires", names: ["Camila", "Mateo", "Valentina", "Thiago", "Lucia", "Benicio"] },
  { code: "KE", name: "Kenya", city: "Nairobi", names: ["Amina", "Kevin", "Wanjiku", "Brian", "Njeri", "Otieno"] },
  { code: "SE", name: "Sweden", city: "Stockholm", names: ["Elsa", "Oscar", "Astrid", "Erik", "Alva", "Nils"] },
  { code: "NL", name: "Netherlands", city: "Amsterdam", names: ["Daan", "Sanne", "Lars", "Femke", "Tess", "Bram"] },
  { code: "SG", name: "Singapore", city: "Singapore", names: ["Wei", "Nurul", "Kai", "Mei", "Aisha", "Jun"] },
  { code: "AE", name: "United Arab Emirates", city: "Dubai", names: ["Fatima", "Omar", "Layla", "Yusuf", "Mariam", "Ali"] },
  { code: "TH", name: "Thailand", city: "Bangkok", names: ["Nalin", "Arthit", "Ploy", "Kitt", "Mint", "Chai"] },
  { code: "CO", name: "Colombia", city: "Bogotá", names: ["Salome", "Andres", "Mariana", "Juan", "Valeria", "Camilo"] },
  { code: "PK", name: "Pakistan", city: "Karachi", names: ["Ayesha", "Ahmed", "Fatima", "Hassan", "Zara", "Bilal"] },
  { code: "BD", name: "Bangladesh", city: "Dhaka", names: ["Fahim", "Nila", "Rahim", "Sadia", "Arif", "Maliha"] },
  { code: "CN", name: "China", city: "Shanghai", names: ["Wei", "Mei", "Jun", "Yuting", "Hao", "Xinyi"] },
  { code: "ZA", name: "South Africa", city: "Cape Town", names: ["Thabo", "Lerato", "Sipho", "Aisha", "Johan", "Naledi"] },
  { code: "PT", name: "Portugal", city: "Lisbon", names: ["Ines", "Tiago", "Beatriz", "Joao", "Marta", "Rafael"] },
  { code: "RO", name: "Romania", city: "Bucharest", names: ["Andrei", "Elena", "Mihai", "Ioana", "Alex", "Maria"] },
  { code: "UA", name: "Ukraine", city: "Kyiv", names: ["Oksana", "Dmytro", "Sofia", "Andriy", "Nastia", "Maksym"] },
  { code: "GH", name: "Ghana", city: "Accra", names: ["Ama", "Kwame", "Abena", "Kofi", "Efua", "Yaw"] },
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
