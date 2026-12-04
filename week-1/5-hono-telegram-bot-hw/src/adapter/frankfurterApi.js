const API_BASE_URL = 'https://api.frankfurter.dev/v2';

export function createFrankfurterApi() {
  async function getRate(base, quote) {
    const from = base.toLowerCase();
    const to = quote.toLowerCase();
    const res = await fetch(
      `${API_BASE_URL}/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}`,
    );
    const data = await res.json().catch(() => null);
    const rate = Number(data?.rate);

    if (!res.ok || !data || !Number.isFinite(rate)) {
      throw new Error(data?.message || `Frankfurter HTTP ${res.status}`);
    }

    return { rate };
  }

  return { getRate };
}
