import type { AnalyticsWindowDays } from "@/lib/academy/analytics";
import { AcademyError } from "@/lib/academy/errors";
import { academyRoute } from "@/lib/academy/http";
import { getAcademyAnalytics, validateAcademyDate } from "@/lib/academy/server";

function parseWindowDays(value: string | null): AnalyticsWindowDays {
  if (!value) return 14;
  if (value === "7") return 7;
  if (value === "14") return 14;
  if (value === "30") return 30;
  throw new AcademyError("Choose a 7, 14, or 30 day analytics window.");
}

export async function GET(request: Request) {
  return academyRoute(() => {
    const url = new URL(request.url);
    const days = parseWindowDays(url.searchParams.get("days"));
    const endDate = validateAcademyDate(url.searchParams.get("endDate"));
    return getAcademyAnalytics(days, endDate);
  });
}
