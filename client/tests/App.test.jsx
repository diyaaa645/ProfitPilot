
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import App from "../src/App.jsx";

const mockResponse = (data) => ({
  ok: true,
  status: 200,
  json: async () => data,
});

describe("ProfitPilot App", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        const path = String(url);

        if (path.includes("/summary")) {
          return mockResponse({
            income: 0,
            expenses: 0,
            profit: 0,
            margin: 0,
            totalIncome: 0,
            totalExpenses: 0,
            totalProfit: 0,
            profitMargin: 0,
            daily: [],
            categories: [],
          });
        }

        if (path.includes("/insights")) {
          return mockResponse({ insights: [] });
        }

        if (path.includes("/transactions")) {
          return mockResponse([]);
        }

        return mockResponse({});
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders the ProfitPilot dashboard", async () => {
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getAllByText(/dashboard/i).length
      ).toBeGreaterThan(0);
    });
  });

  it("loads transaction data from the API", async () => {
    render(<App />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    expect(
      global.fetch.mock.calls.some(([url]) =>
        String(url).includes("/transactions")
      )
    ).toBe(true);
  });

  it("loads summary and insights from the API", async () => {
    render(<App />);

    await waitFor(() => {
      const requestedUrls = global.fetch.mock.calls.map(([url]) =>
        String(url)
      );

      expect(
        requestedUrls.some((url) => url.includes("/summary"))
      ).toBe(true);

      expect(
        requestedUrls.some((url) => url.includes("/insights"))
      ).toBe(true);
    });
  });
});
