/**
 * The first-order lesson's step chart, read off its rows: the starting
 * tangent has a value at every time up to τ, so the tooltip names it wherever
 * the line is drawn, and none after (Marcel, 2026-12-02: it read "–" at every
 * time but the first).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { mockCourse } from "@/test/course";
import { renderWithProviders } from "@/test/render";
import { FirstOrderLesson } from "./lesson-first-order";

type Row = { x: number; value?: number; tangent?: number };
const charts: Row[][] = [];

vi.mock("@/shared/charts/series-chart", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/charts/series-chart")>();
  return {
    ...actual,
    SeriesChart: (props: { rows: Row[] }) => {
      charts.push(props.rows);
      return null;
    },
  };
});

beforeEach(() => {
  charts.length = 0;
  mockCourse();
});
afterEach(() => vi.restoreAllMocks());

describe("the step chart", () => {
  it("gives the starting tangent a value at every time up to τ, on its straight line, and none after", async () => {
    renderWithProviders(<FirstOrderLesson />);
    // The lesson has more charts than this one: the step chart's rows carry a tangent.
    const step = (rows: Row[]) => rows.some((r) => r.tangent !== undefined);
    await waitFor(() => expect(charts.some(step)).toBe(true));
    const rows = charts.filter(step).at(-1)!;
    const withTangent = rows.filter((r) => r.tangent !== undefined);
    const end = withTangent.at(-1)!;
    const start = withTangent[0];
    expect(start.x).toBe(0);
    // More than the two ends: every time up to τ.
    expect(withTangent.length).toBe(rows.filter((r) => r.x <= end.x).length);
    expect(withTangent.length).toBeGreaterThan(2);
    for (const r of withTangent) {
      expect(r.tangent).toBeCloseTo(start.tangent! + ((end.tangent! - start.tangent!) * r.x) / end.x, 9);
    }
    expect(rows.filter((r) => r.x > end.x).every((r) => r.tangent === undefined)).toBe(true);
  });
});
