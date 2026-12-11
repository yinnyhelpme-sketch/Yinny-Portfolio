const ANALYTICS_BASE = "https://apis.roblox.com/analytics-query-api/v1";

export type AnalyticsPoint = { time: string; value: number; breakdown?: unknown[] };

export async function queryAnalyticsMetric(
  universeId: string,
  metric: string,
  startTime: string,
  endTime: string,
  breakdown?: string[],
  granularity: "OneDay" | "OneWeek" | "OneMonth" = "OneDay"
): Promise<AnalyticsPoint[]> {
  const key = process.env.ROBLOX_OPEN_CLOUD_API_KEY;
  if (!key) return [];
  const headers = { "x-api-key": key, "Content-Type": "application/json", Accept: "application/json" };
  const response = await fetch(`${ANALYTICS_BASE}/universes/${universeId}/metrics`, {
    method: "POST",
    headers,
    body: JSON.stringify({ metric, granularity, startTime, endTime, ...(breakdown ? { breakdown } : {}) }),
    cache: "no-store"
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Roblox Analytics API ${response.status}: ${detail.slice(0, 200)}`);
  }
  let payload = await response.json();
  // Roblox may return a long-running operation instead of completed metric values.
  for (let attempt = 0; payload.done === false && typeof payload.path === "string" && attempt < 5; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const operationUrl = new URL(payload.path, "https://apis.roblox.com/analytics-query-api/");
    const operationResponse = await fetch(operationUrl, { headers, cache: "no-store" });
    if (!operationResponse.ok) {
      const detail = await operationResponse.text().catch(() => "");
      throw new Error(`Roblox Analytics operation ${operationResponse.status}: ${detail.slice(0, 200)}`);
    }
    payload = await operationResponse.json();
  }
  if (payload.done === false) throw new Error("Roblox Analytics query has not completed yet.");
  const values = Array.isArray(payload.response?.values) ? payload.response.values : [];
  return values.flatMap((series: any) =>
    (Array.isArray(series.dataPoints) ? series.dataPoints : [])
      .filter((point: any) => typeof point.time === "string" && typeof point.value === "number")
      .map((point: any) => ({ time: point.time, value: point.value, breakdown: series.breakdowns ?? [] }))
  );
}
