import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type KeywordResult = {
  rank: number;
  keyword: string;
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  competition: number | null;
  competitionLevel: string | null;
  intent: string;
  coreKeyword: string;
  isLongTail: boolean;
};

function cleanKeyword(value: string): string {
  return value
    .toLowerCase()
    .replace(/\brealestate\b/g, "real estate")
    .replace(/\s+/g, " ")
    .trim();
}

function getIntent(keyword: string): string {
  const value = keyword.toLowerCase().trim();

  if (/\b(login|sign in|signin|official website|website|portal|download)\b/.test(value)) {
    return "Navigational";
  }

  if (/\b(buy|order|hire|book|purchase|subscribe|apply|register|contact|appointment)\b/.test(value)) {
    return "Transactional";
  }

  if (/\b(price|pricing|cost|cheap|best|top|review|reviews|comparison|compare|service|services|agency|company|companies|tool|software|course|consultant|expert|package|packages|clinic|clinics|hospital|hospitals|near me)\b/.test(value)) {
    return "Commercial";
  }

  if (/\b(how|what|why|when|where|guide|tutorial|tips|meaning|definition|benefits|examples)\b/.test(value)) {
    return "Informational";
  }

  return "Informational";
}

function isLongTailKeyword(keyword: string): boolean {
  const value = keyword.toLowerCase().trim();
  const words = value.split(/\s+/).filter(Boolean);

  const specificPatterns = [
    /\bnear me\b/,
    /\bfor sale\b/,
    /\bfor rent\b/,
    /\bfor beginners\b/,
    /\bfor business\b/,
    /\bfor freshers\b/,
    /\bhow to\b/,
    /\bwhere to\b/,
    /\btop \d+\b/,
    /\bopen now\b/,
    /\bwith price\b/,
    /\bwith reviews\b/,
    /\bbest .+ for\b/,
  ];

  if (specificPatterns.some((pattern) => pattern.test(value))) {
    return words.length >= 4;
  }

  // Long phrases without a clear qualifier need at least 6 words.
  return words.length >= 6;
}
function isUsefulKeyword(keyword: string): boolean {
  if (!keyword) return false;
  if (keyword.length < 2) return false;
  if (keyword.length > 100) return false;

  const words = keyword.split(/\s+/).filter(Boolean);

  if (words.length === 0 || words.length > 12) {
    return false;
  }

  // Reject obvious person-name style suggestions.
  const nameLikePatterns = [
    /\b(bo-ram|bum-june|eun-soo|ji-hoon|ji-hye|hyun-jin|su-min|hye-won)\b/i,
    /\b(taeji|taiji|nari|rina|jun|joon|hyun|eve|dan|guk|ha)\b/i,
  ];

 if (nameLikePatterns.some((pattern) => pattern.test(keyword))) {
  return false;
}

const noisySuggestionPatterns = [
  /\bku\b/i,
  /\bluxe\b/i,
  /\bomscs\b/i,
];

if (noisySuggestionPatterns.some((pattern) => pattern.test(keyword))) {
  return false;
}

const unwantedBrandPatterns = [
  /\bask properties\b/i,
  /\bsubhagruha\b/i,
];

if (unwantedBrandPatterns.some((pattern) => pattern.test(keyword))) {
  return false;
}

return true;
}

function buildKeywordResults(
  seedKeyword: string,
  suggestions: string[],
): KeywordResult[] {
  const seed = cleanKeyword(seedKeyword);

  const unique = Array.from(
    new Set(
      [seed, ...suggestions]
        .map(cleanKeyword)
        .filter(isUsefulKeyword),
    ),
  );
    const seedWords = seed.split(/\s+/).filter(Boolean);

    const suspiciousWords = new Set([
      "seonghyeon",
      "seoul",
      "seoulskin",
      "seozoom",
      "seoquake",
      "quartz",
      "zaragoza",
      "znacenje",
      "znaczenie",
      "zilla",
      "zac",
      "bo-ram",
      "bum-june",
      "eun-soo",
      "ji-hoon",
      "ji-hye",
      "hyun",
      "hyun-jin",
      "rina",
      "nari",
      "taiji",
      "taeji",
      "khazana",
      "yoon-jeong",
      "young-hee",
      "dal-mi",
      "london",
      "zurich",
      "shopee",
      "udemy",
      "upwork",
      "github",
    ]);

    const relevant = unique.filter((keyword) => {
      if (keyword !== seed && /seed$/i.test(keyword)) {
        return false;
      }
      if (keyword === seed) {
        return true;
      }

      const keywordWords = keyword.split(/\s+/);

      // Every seed word must appear in the suggestion.
      const containsSeed = keywordWords.some((_, index) =>
        seedWords.every(
          (seedWord, offset) =>
            keywordWords[index + offset] === seedWord,
        ),
      );

      if (!containsSeed) {
        return false;
      }

      // Reject known irrelevant/proper-name suggestions.
      if (
        seedWords.length === 1 &&
        keywordWords.some((word) => suspiciousWords.has(word))
      ) {
        return false;
      }

      return true;
    });

    const ranked = relevant
    .sort((a, b) => {
      if (a === seed) return -1;
      if (b === seed) return 1;

      const aLongTail = isLongTailKeyword(a);
      const bLongTail = isLongTailKeyword(b);

      // Keep shorter related keywords first.
      if (aLongTail !== bLongTail) {
        return aLongTail ? 1 : -1;
      }

      const aWords = a.split(/\s+/).length;
      const bWords = b.split(/\s+/).length;

      if (aWords !== bWords) {
        return aWords - bWords;
      }

      return a.localeCompare(b);
    })
    .slice(0, 100);

  return ranked.map((keyword, index) => ({
    rank: index + 1,
    keyword,
    searchVolume: null,
    keywordDifficulty: null,
    cpc: null,
    competition: null,
    competitionLevel: null,
    intent: getIntent(keyword),
    coreKeyword: seed,
    isLongTail: isLongTailKeyword(keyword),
  }));
}
type DataForSeoKeywordMetrics = {
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  competition: number | null;
  competitionLevel: string | null;
  intent: string | null;
};
type DataForSeoOverviewResponse = {
  tasks?: Array<{
    status_code?: number;
    status_message?: string;
    result?: Array<{
      items?: Array<{
        keyword?: string;
        keyword_info?: {
          search_volume?: number | null;
          cpc?: number | null;
          competition?: number | null;
          competition_level?: string | null;
        };
        keyword_properties?: {
          keyword_difficulty?: number | null;
        };
        search_intent_info?: {
          main_intent?: string | null;
        };
      }>;
    }>;
  }>;
};
type DataForSeoDifficultyResponse = {
  tasks?: Array<{
    status_code?: number;
    status_message?: string;
    result?: Array<{
      items?: Array<{
        keyword?: string;
        keyword_difficulty?: number | null;
      }>;
    }>;
  }>;
};
function getDataForSeoCredentials() {
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;

  if (!login || !password) {
    console.error("DataForSEO credentials missing:", {
      loginConfigured: Boolean(login),
      passwordConfigured: Boolean(password),
    });
    return null;
  }

  return {
    login,
    password,
    auth: Buffer.from(`${login}:${password}`).toString("base64"),
  };
}
async function fetchGoogleSuggestions(
  query: string,
  languageCode: string,
): Promise<string[]> {
  const url =
    `https://suggestqueries.google.com/complete/search` +
    `?client=firefox` +
    `&q=${encodeURIComponent(query)}` +
    `&hl=${encodeURIComponent(languageCode)}`;

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; SEOMETRICHUB Keyword Research/1.0)",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Google suggestions HTTP error:", response.status, response.statusText);
      return [];
    }

    const data = await response.json().catch((error) => {
      console.error("Google suggestions JSON error:", error);
      return null;
    });

    if (!Array.isArray(data) || !Array.isArray(data[1])) {
      console.error("Google suggestions invalid response format");
      return [];
    }

    const suggestions = data[1]
      .filter((item): item is string => typeof item === "string")
      .map(cleanKeyword)
      .filter(isUsefulKeyword);

    console.log("Google suggestions received:", suggestions.length);
    return suggestions;
  } catch (error) {
    console.error("Google suggestions network error:", error);
    return [];
  }
}
async function fetchDataForSeoOverview(
  keywords: string[],
  locationName: string,
  languageCode: string,
): Promise<Map<string, DataForSeoKeywordMetrics>> {
  const credentials = getDataForSeoCredentials();

  if (!credentials || keywords.length === 0) {
    return new Map();
  }

  try {
    const response = await fetch(
      "https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_overview/live",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials.auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          {
            keywords,
            location_name: locationName,
            language_code: languageCode,
          },
        ]),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("DataForSEO overview HTTP error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorBody.slice(0, 1000),
      });
      return new Map();
    }

    const data =
      (await response.json()) as DataForSeoOverviewResponse;

    for (const task of data.tasks ?? []) {
      if (task.status_code !== 20000) {
        console.error("DataForSEO overview task error:", {
          status_code: task.status_code,
          status_message: task.status_message,
        });
      }
    }

    const result = new Map<string, DataForSeoKeywordMetrics>();

    for (const task of data.tasks ?? []) {
      for (const resultBlock of task.result ?? []) {
        for (const item of resultBlock.items ?? []) {
          const keyword = cleanKeyword(item.keyword ?? "");

          if (!keyword) {
            continue;
          }

          result.set(keyword, {
            searchVolume:
              item.keyword_info?.search_volume ?? null,
            keywordDifficulty:
              item.keyword_properties?.keyword_difficulty ?? null,
            cpc: item.keyword_info?.cpc ?? null,
            competition:
              item.keyword_info?.competition ?? null,
            competitionLevel:
              item.keyword_info?.competition_level ?? null,
            intent:
              item.search_intent_info?.main_intent ?? null,
          });
        }
      }
    }

    console.info("DataForSEO overview response:", {
      taskStatuses: (data.tasks ?? []).map((task) => ({
        statusCode: task.status_code ?? null,
        statusMessage: task.status_message ?? null,
      })),
      itemCount: result.size,
    });

    return result;
  } catch (error) {
    console.error("DataForSEO overview error:", error);
    return new Map();
  }
}
async function fetchDataForSeoDifficulty(
  keywords: string[],
  locationName: string,
  languageCode: string,
): Promise<Map<string, number | null>> {
  const credentials = getDataForSeoCredentials();

  if (!credentials || keywords.length === 0) {
    return new Map();
  }

  try {
    const response = await fetch(
      "https://api.dataforseo.com/v3/dataforseo_labs/google/bulk_keyword_difficulty/live",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials.auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          {
            keywords,
            location_name: locationName,
            language_code: languageCode,
          },
        ]),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("DataForSEO difficulty HTTP error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorBody.slice(0, 1000),
      });
      return new Map();
    }

    const data =
      (await response.json()) as DataForSeoDifficultyResponse;

    for (const task of data.tasks ?? []) {
      if (task.status_code !== 20000) {
        console.error("DataForSEO difficulty task error:", {
          status_code: task.status_code,
          status_message: task.status_message,
        });
      }
    }

    const result = new Map<string, number | null>();

    for (const task of data.tasks ?? []) {
      for (const resultBlock of task.result ?? []) {
        for (const item of resultBlock.items ?? []) {
          const keyword = cleanKeyword(item.keyword ?? "");

          if (!keyword) {
            continue;
          }

          result.set(
            keyword,
            item.keyword_difficulty ?? null,
          );
        }
      }
    }

    console.info("DataForSEO difficulty response:", {
      taskStatuses: (data.tasks ?? []).map((task) => ({
        statusCode: task.status_code ?? null,
        statusMessage: task.status_message ?? null,
      })),
      itemCount: result.size,
    });

    return result;
  } catch (error) {
    console.error("DataForSEO difficulty error:", error);
    return new Map();
  }
}
async function collectSuggestions(
  seedKeyword: string,
  languageCode: string,
): Promise<string[]> {
  const seed = cleanKeyword(seedKeyword);

  // Use only actual Google suggestions for the exact seed keyword.
  return fetchGoogleSuggestions(seed, languageCode);
}
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          error: "Please sign in to use keyword research.",
        },
        { status: 401 },
      );
    }

    const body = await request.json();

    const keyword =
      typeof body.keyword === "string"
        ? body.keyword.trim()
        : "";


    const location =
      typeof body.location === "string" &&
      body.location.trim()
        ? body.location.trim()
        : "India";

    const languageCode =
      typeof body.languageCode === "string" &&
      body.languageCode.trim()
        ? body.languageCode.trim()
        : "en";

    if (!keyword) {
      return NextResponse.json(
        {
          error: "Keyword is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (keyword.length > 80) {
      return NextResponse.json(
        {
          error: "Keyword must be 80 characters or less.",
        },
        {
          status: 400,
        },
      );
    }

    const { data: quotaRows, error: quotaError } = await supabase.rpc(
      "consume_tool_usage",
      {
        p_user_id: user.id,
        p_tool: "keyword_search",
      },
    );

    if (quotaError) {
      console.error("Keyword quota check failed:", {
        message: quotaError.message,
        code: quotaError.code,
      });

      return NextResponse.json(
        {
          error: "Unable to verify your keyword usage limit.",
        },
        { status: 500 },
      );
    }

    const quota = Array.isArray(quotaRows) ? quotaRows[0] : null;

    if (!quota) {
      return NextResponse.json(
        {
          error: "Unable to verify your keyword usage limit.",
        },
        { status: 500 },
      );
    }

    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: "Monthly keyword search limit reached.",
          quota: {
            used: quota.used,
            limit: quota.limit_value,
            remaining: quota.remaining,
            periodEnd: quota.period_end,
          },
        },
        { status: 429 },
      );
    }

    const suggestions = await collectSuggestions(
      keyword,
      languageCode,
    );

    let keywords = buildKeywordResults(
      keyword,
      suggestions,
    );

    const metricKeywords = keywords
      .map((item) => item.keyword)
      .slice(0, 100);

    const [overviewMetrics, difficultyMetrics] =
      await Promise.all([
        fetchDataForSeoOverview(
          metricKeywords,
          location,
          languageCode,
        ),
        fetchDataForSeoDifficulty(
          metricKeywords,
          location,
          languageCode,
        ),
      ]);

    keywords = keywords.map((item) => {
      const overview = overviewMetrics.get(item.keyword);
      const difficulty = difficultyMetrics.get(item.keyword);

      return {
        ...item,
        searchVolume: overview?.searchVolume ?? item.searchVolume,
        keywordDifficulty:
          difficulty ??
          overview?.keywordDifficulty ??
          item.keywordDifficulty,
        cpc: overview?.cpc ?? item.cpc,
        competition: overview?.competition ?? item.competition,
        competitionLevel:
          overview?.competitionLevel ?? item.competitionLevel,
        intent: (() => {
          const providerIntent = overview?.intent?.trim().toLowerCase();
          const validIntents: Record<string, string> = {
            informational: "Informational",
            navigational: "Navigational",
            commercial: "Commercial",
            transactional: "Transactional",
          };

          return providerIntent && validIntents[providerIntent]
            ? validIntents[providerIntent]
            : item.intent;
        })(),
      };
    });

    const metricsAvailable = keywords.some(
      (item) =>
        (item.searchVolume !== null && item.searchVolume !== undefined) ||
        (item.cpc !== null && item.cpc !== undefined) ||
        (item.keywordDifficulty !== null && item.keywordDifficulty !== undefined),
    );

    const seedWords = cleanKeyword(keyword).split(/\s+/);

    const brandSuggestionModifiers = new Set([
      "best", "top", "cheap", "affordable", "famous", "leading",
      "near", "me", "in", "at", "open", "now", "price", "cost",
      "services", "service", "reviews", "review", "photos",
      "guide", "tips", "children", "child", "kids", "care",
      "doctor", "doctors", "dentist", "dentists", "hospital",
      "hospitals", "clinic", "clinics", "the", "and"
    ]);

    const brandSuggestions = keywords.filter((item) => {
      const words = item.keyword.split(/\s+/);
      if (item.keyword === cleanKeyword(keyword)) return false;

      const seedIndex = words.findIndex((_, index) =>
        seedWords.every((word, offset) => words[index + offset] === word)
      );

      if (seedIndex <= 0) return false;

      const prefixWords = words.slice(0, seedIndex);
      return prefixWords.some((word) => !brandSuggestionModifiers.has(word));
    }).slice(0, 50);

    const brandSuggestionSet = new Set(
      brandSuggestions.map((item) => item.keyword)
    );

    const relatedKeywords = keywords
      .filter((item) =>
        item.keyword !== cleanKeyword(keyword) &&
        !brandSuggestionSet.has(item.keyword)
      )
      .slice(0, 50);

    const longTailKeywords = keywords
      .filter((item) => item.isLongTail)
      .slice(0, 50);
    return NextResponse.json({
      provider: metricsAvailable ? "dataforseo" : "google-suggestions",
      metricsAvailable,

      seedKeyword: keyword,
      location,
      languageCode,

      totalKeywords: keywords.length,

      keywords,
      relatedKeywords,
      brandSuggestions,
      longTailKeywords,

      note:
        metricsAvailable
          ? "Metrics are provided by the keyword data provider where available. Missing values are shown as unavailable."
          : "Search volume, keyword difficulty and CPC are unavailable because no keyword metrics were returned.",
    });
  } catch (error) {
    console.error("Keyword research error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected keyword research error.",
      },
      {
        status: 500,
      },
    );
  }
}
