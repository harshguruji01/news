import type { NormalizedArticle, PrimarySection } from "../news-api/types";

export interface ClassificationResult {
  primarySection: PrimarySection;
  categorySlug: string;
  country: string;
  region: string;
  stateName: string;
  needsReview: boolean;
  reason: string;
}

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "New Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const INDIA_CONTEXT_TERMS = [
  "india", "indian", "new delhi", "mumbai", "bengaluru", "bangalore", "chennai",
  "kolkata", "hyderabad", "ahmedabad", "pune", "lok sabha", "rajya sabha",
  "rbi", "reserve bank of india", "sebi", "isro", "supreme court of india",
  "niti aayog", "rupee", "inr", "bcci", "ipl", "modi", "parliament of india",
];

const INTERNATIONAL_INDICATORS = [
  "united states", "u.s.", "usa", "washington", "white house", "pentagon",
  "united kingdom", "uk", "london", "european union", "brussels", "paris",
  "berlin", "china", "beijing", "russia", "moscow", "ukraine", "kyiv",
  "japan", "tokyo", "middle east", "israel", "gaza", "iran", "australia",
  "canada", "united nations", "un security council", "nato", "imf", "world bank",
];

const COUNTRY_REGION_MAP: Record<string, { country: string; region: string }> = {
  IN: { country: "India", region: "Asia" },
  US: { country: "United States", region: "North America" },
  CA: { country: "Canada", region: "North America" },
  MX: { country: "Mexico", region: "North America" },
  GB: { country: "United Kingdom", region: "Europe" },
  UK: { country: "United Kingdom", region: "Europe" },
  FR: { country: "France", region: "Europe" },
  DE: { country: "Germany", region: "Europe" },
  IT: { country: "Italy", region: "Europe" },
  ES: { country: "Spain", region: "Europe" },
  UA: { country: "Ukraine", region: "Europe" },
  RU: { country: "Russia", region: "Europe" },
  CN: { country: "China", region: "Asia" },
  JP: { country: "Japan", region: "Asia" },
  KR: { country: "South Korea", region: "Asia" },
  SG: { country: "Singapore", region: "Asia" },
  AE: { country: "UAE", region: "Middle East" },
  SA: { country: "Saudi Arabia", region: "Middle East" },
  IL: { country: "Israel", region: "Middle East" },
  BR: { country: "Brazil", region: "South America" },
  AR: { country: "Argentina", region: "South America" },
  ZA: { country: "South Africa", region: "Africa" },
  NG: { country: "Nigeria", region: "Africa" },
  EG: { country: "Egypt", region: "Africa" },
  AU: { country: "Australia", region: "Asia-Pacific" },
};

const CATEGORY_KEYWORDS: Array<{ slug: string; terms: string[] }> = [
  { slug: "politics", terms: ["election", "parliament", "government", "minister", "policy", "senate", "congress", "vote", "diplomacy"] },
  { slug: "economy", terms: ["gdp", "inflation", "central bank", "rbi", "fed", "interest rate", "fiscal", "trade deficit", "recession"] },
  { slug: "business", terms: ["market", "stock", "shares", "startup", "revenue", "earnings", "ipo", "acquisition", "company", "corporate"] },
  { slug: "technology", terms: ["ai", "artificial intelligence", "software", "tech", "cyber", "semiconductor", "chip", "google", "apple", "microsoft", "5g"] },
  { slug: "science", terms: ["space", "nasa", "isro", "research", "scientists", "quantum", "discovery", "astronomy", "physics", "genome"] },
  { slug: "education", terms: ["university", "school", "students", "exam", "cbse", "neet", "jee", "scholarship", "education", "college"] },
  { slug: "sports", terms: ["cricket", "football", "fifa", "olympics", "tennis", "match", "tournament", "ipl", "bcci", "world cup", "championship"] },
  { slug: "environment", terms: ["climate", "carbon", "renewable", "solar", "wildlife", "pollution", "emissions", "flood", "monsoon", "environment"] },
  { slug: "health", terms: ["health", "vaccine", "hospital", "who", "disease", "medical", "clinical", "wellness", "virus"] },
  { slug: "entertainment", terms: ["film", "movie", "cinema", "bollywood", "hollywood", "music", "actor", "festival", "streaming"] },
  { slug: "world-affairs", terms: ["un", "nato", "summit", "treaty", "sanctions", "foreign", "ambassador", "geopolitics"] },
];

export function mapCategorySlug(hint: string, title: string, summary: string): string {
  const normalizedHint = hint.trim().toLowerCase();
  const directMap: Record<string, string> = {
    politics: "politics",
    general: "politics",
    nation: "politics",
    business: "business",
    economy: "economy",
    technology: "technology",
    tech: "technology",
    science: "science",
    education: "education",
    sports: "sports",
    environment: "environment",
    health: "health",
    entertainment: "entertainment",
    world: "world-affairs",
    "world-affairs": "world-affairs",
  };
  if (directMap[normalizedHint]) {
    return directMap[normalizedHint];
  }

  const text = `${title} ${summary}`.toLowerCase();
  for (const cat of CATEGORY_KEYWORDS) {
    if (cat.terms.some((t) => text.includes(t))) {
      return cat.slug;
    }
  }
  return "world-affairs";
}

export function classifyArticle(article: NormalizedArticle): ClassificationResult {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  const countryCode = (article.countryHint || "").trim().toUpperCase();
  const categorySlug = mapCategorySlug(article.categoryHint, article.title, article.summary);

  let stateName = "";
  for (const st of INDIAN_STATES) {
    if (text.includes(st.toLowerCase())) {
      stateName = st;
      break;
    }
  }

  const indiaScore = INDIA_CONTEXT_TERMS.reduce(
    (acc, term) => (text.includes(term) ? acc + 1 : acc),
    stateName ? 2 : 0
  );
  const intlScore = INTERNATIONAL_INDICATORS.reduce(
    (acc, term) => (text.includes(term) ? acc + 1 : acc),
    0
  );

  // Rule 1: Explicit strong international context overrides Indian publisher country
  if (intlScore >= 2 && indiaScore === 0) {
    const mapped = COUNTRY_REGION_MAP[countryCode && countryCode !== "IN" ? countryCode : ""] ?? {
      country: "Global",
      region: "World",
    };
    return {
      primarySection: "international",
      categorySlug,
      country: mapped.country,
      region: mapped.region,
      stateName: "",
      needsReview: false,
      reason: "Strong international story context",
    };
  }

  // Rule 2: Strong India context or country=IN with non-conflicting context
  if (indiaScore >= 1 && intlScore === 0) {
    return {
      primarySection: "national",
      categorySlug: categorySlug === "world-affairs" ? "politics" : categorySlug,
      country: "India",
      region: "Asia",
      stateName,
      needsReview: false,
      reason: "India-focused story context",
    };
  }

  // Rule 3: Provider explicitly tagged non-India country
  if (countryCode && countryCode !== "IN" && COUNTRY_REGION_MAP[countryCode]) {
    const mapped = COUNTRY_REGION_MAP[countryCode];
    return {
      primarySection: "international",
      categorySlug,
      country: mapped.country,
      region: mapped.region,
      stateName: "",
      needsReview: indiaScore > 0,
      reason: indiaScore > 0 ? "Mixed India + foreign country signals" : `Provider country ${countryCode}`,
    };
  }

  // Rule 4: Provider tagged IN but story has mixed/unclear context
  if (countryCode === "IN") {
    return {
      primarySection: indiaScore >= intlScore ? "national" : "international",
      categorySlug,
      country: indiaScore >= intlScore ? "India" : "Global",
      region: indiaScore >= intlScore ? "Asia" : "World",
      stateName,
      needsReview: intlScore > 0 && indiaScore === 0,
      reason:
        intlScore > 0 && indiaScore === 0
          ? "Provider country IN but story references international entities"
          : "Provider country IN",
    };
  }

  // Rule 5: Ambiguous metadata & context -> route to editorial review
  return {
    primarySection: "international",
    categorySlug,
    country: "Global",
    region: "World",
    stateName: "",
    needsReview: true,
    reason: "Incomplete country metadata and ambiguous context",
  };
}
