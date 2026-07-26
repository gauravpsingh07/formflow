import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Analytics from "./Analytics";

const mocks = vi.hoisted(() => ({
  getFormAnalytics: vi.fn(),
  listForms: vi.fn(),
}));

vi.mock("../lib/forms.api", () => ({
  getFormAnalytics: mocks.getFormAnalytics,
  listForms: mocks.listForms,
}));

describe("Analytics accessibility", () => {
  beforeEach(() => {
    mocks.getFormAnalytics.mockReset();
    mocks.listForms.mockReset();
    mocks.listForms.mockResolvedValue([
      {
        id: "form-1",
        title: "Community follow-up",
        status: "PUBLISHED",
      },
    ]);
    mocks.getFormAnalytics.mockResolvedValue({
      form: {
        id: "form-1",
        title: "Community follow-up",
        slug: "community-follow-up",
        status: "PUBLISHED",
      },
      summary: {
        totalResponses: 3,
        responsesInRange: 3,
        completionRatePercent: 100,
        averageAnswersPerResponse: 2,
        averageCompletionTimeSeconds: 30,
        totalFields: 2,
        requiredFields: 1,
      },
      submissionsOverTime: [
        { date: "2026-07-24", count: 2 },
        { date: "2026-07-25", count: 1 },
      ],
      fieldSummary: [],
    });
  });

  it("provides a complete text description for the submissions chart", async () => {
    render(
      <MemoryRouter
        initialEntries={["/analytics?formId=form-1&days=14"]}
      >
        <Analytics />
      </MemoryRouter>
    );

    const chart = await screen.findByRole("figure", {
      name: "Submissions over time",
    });
    const summaryId = chart.getAttribute("aria-describedby");
    const summary = document.getElementById(summaryId);

    expect(summary.textContent).toContain("3 submissions across 2 days");
    expect(summary.textContent).toContain(
      "Highest daily count: 2 on 2026-07-24"
    );
    expect(summary.textContent).toContain("2026-07-25: 1");
  });
});
