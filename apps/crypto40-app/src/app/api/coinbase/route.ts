import { NextResponse } from "next/server";

const COINBASE_API_URL = "https://api.coinbase.com/v2";

interface CoinbaseExchangeRates {
  data: {
    currency: string;
    rates: Record<string, string>;
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tickers = searchParams.get("tickers");

    if (!tickers) {
      return NextResponse.json({ error: "Missing tickers parameter" }, { status: 400 });
    }

    const tickerList = tickers.split(",").map((t) => t.trim().toUpperCase());

    const response = await fetch(`${COINBASE_API_URL}/exchange-rates?currency=USD`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.statusText}`);
    }

    const data: CoinbaseExchangeRates = await response.json();
    const usdRates = data.data.rates;

    const prices: Record<string, { usd: number; ticker: string } | null> = {};

    for (const ticker of tickerList) {
      const rate = usdRates[ticker];
      if (rate) {
        //price = 1 / rate
        prices[ticker] = {
          ticker,
          usd: 1 / parseFloat(rate),
        };
      } else {
        prices[ticker] = null;
      }
    }

    return NextResponse.json({
      prices,
      timestamp: new Date().toISOString(),
      source: "coinbase",
    });
  } catch (error) {
    console.error("Error fetching from Coinbase:", error);
    return NextResponse.json({ error: "Failed to fetch coin data" }, { status: 500 });
  }
}
