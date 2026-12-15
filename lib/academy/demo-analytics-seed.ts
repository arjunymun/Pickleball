import type {
  AdminAnalyticsPayload,
  AnalyticsWindowDays,
} from "@/lib/academy/analytics";
import { getSandboxAnalytics } from "@/lib/academy/sandbox-store";
import { indiaDate } from "@/lib/academy/time";

export function buildDemoAnalytics(
  windowDays: AnalyticsWindowDays = 14,
): AdminAnalyticsPayload {
  return getSandboxAnalytics(windowDays, indiaDate());
}
