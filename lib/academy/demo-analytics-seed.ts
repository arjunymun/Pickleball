import type {
  AdminAnalyticsPayload,
  AnalyticsWindowOption,
} from "@/lib/academy/analytics";
import { getSandboxAnalytics } from "@/lib/academy/sandbox-store";
import { indiaDate } from "@/lib/academy/time";

export function buildDemoAnalytics(
  window: AnalyticsWindowOption = 14,
): AdminAnalyticsPayload {
  return getSandboxAnalytics(window, indiaDate());
}
