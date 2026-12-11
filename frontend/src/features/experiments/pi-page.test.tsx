/**
 * Your birthday in π against a mocked server whose answer for the exhibit's
 * date is the real engine's (`test-fixtures.json`): the date searched as six
 * digits and as eight, the chance held back, a random date and a typed one
 * asked of the server by day, month and year, its answer lit in the strip, the
 * table of waits and first places, and the preview's searches through the
 * decimals the browser computes itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { mockApi } from "@eifi1/ui-kit/testing";
import { E, UNCHECKED, legends, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { api } from "@/shared/api/client";
import type { PiDateAnswer, PiDateRequest } from "@/shared/types";
import fixtures from "./test-fixtures.json";
import { PiPage, PiPreview } from "./pi-page";
import { useTried } from "./tried";

const P = E.pi.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const longDate = (year: number, month: number, day: number) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(Date.UTC(year, month - 1, day));

/** The engine's answer for the exhibit's date, 15 July 1970. */
const EXHIBIT = fixtures.pi as PiDateAnswer;

/** A made-up answer for another date: its six digits found twice, its eight not. */
function answerFor(date: PiDateRequest): PiDateAnswer {
  const two = (n: number) => String(n).padStart(2, "0");
  const short = `${two(date.day)}${two(date.month)}${two(date.year % 100)}`;
  const long = `${two(date.day)}${two(date.month)}${date.year}`;
  return {
    ...EXHIBIT,
    short: {
      string: short,
      first: 4321,
      count: 2,
      positions: [4321, 765432],
      before: "12345678901234567890",
      after: "09876543210987654321",
    },
    long: { string: long, first: null, count: 0, positions: [], before: "", after: "" },
  };
}

let asked: PiDateRequest[] = [];

beforeEach(() => {
  useTried.getState().forget();
  asked = [];
  mockApi(api, {
    "GET /experiments/checks": UNCHECKED,
    "GET /experiments/defaults": fixtures.defaults,
    "POST /experiments/pi": ({ body }: { body?: unknown }) => {
      const date = body as PiDateRequest;
      asked.push(date);
      return date.day === 15 && date.month === 7 && date.year === 1970 ? EXHIBIT : answerFor(date);
    },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("your birthday in π", () => {
  it("searches the exhibit's date as six digits and eight, holds back the chance, every equation explained", async () => {
    renderWithProviders(<PiPage />);
    const status = fill(P.status, {
      date: longDate(1970, 7, 15),
      short: fill(P.found_one, { string: "150770", place: "142,782" }),
      long: fill(P.absent, { string: "15071970" }),
    });
    expect(await screen.findByText(status)).toBeInTheDocument();
    expect(asked[0]).toEqual({ day: 15, month: 7, year: 1970 });
    expect(screen.getByText(fill(P.strings, { short: "150770", long: "15071970" }))).toBeInTheDocument();
    const view = screen.getByRole("img", { name: E.pi.view });
    expect(within(view).getByText(fill(E.pi.view_place, { place: "142,782" }))).toBeInTheDocument();
    expect(within(view).getByText(E.pi.view_absent)).toBeInTheDocument();
    expect(screen.queryByText(E.pi.figures.short_chance)).not.toBeInTheDocument();
    expect(screen.queryByText(E.pi.chance.read)).not.toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    showAnswer();
    expect(screen.getByText(E.pi.figures.short_chance)).toBeInTheDocument();
    expect(screen.getByText(P.expected)).toBeInTheDocument();
    expect(screen.getByText(E.pi.chance.read)).toBeInTheDocument();
  });

  it("draws a random date, asks the server for it and lets the answer out", async () => {
    renderWithProviders(<PiPage />);
    await screen.findByText(fill(P.strings, { short: "150770", long: "15071970" }));
    // Halfway through the 36 525 days from 1925: 1 January 1975.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    fireEvent.click(screen.getByRole("button", { name: P.random }));
    const status = fill(P.status, {
      date: longDate(1975, 1, 1),
      short: fill(P.found_other, { string: "010175", place: "4,321", count: 2 }),
      long: fill(P.absent, { string: "01011975" }),
    });
    expect(await screen.findByText(status)).toBeInTheDocument();
    expect(asked.at(-1)).toEqual({ day: 1, month: 1, year: 1975 });
    expect(screen.getByLabelText(P.date)).toHaveValue("1975-01-01");
    expect(screen.getByText(P.expected)).toBeInTheDocument();
  });

  it("asks for a typed date once it is a whole one, and keeps what is half typed in the field", async () => {
    renderWithProviders(<PiPage />);
    await screen.findByText(fill(P.strings, { short: "150770", long: "15071970" }));
    const field = screen.getByLabelText(P.date);
    fireEvent.change(field, { target: { value: "" } });
    expect(field).toHaveValue("");
    fireEvent.change(field, { target: { value: "2004-02-29" } });
    expect(await screen.findByText(fill(P.strings, { short: "290204", long: "29022004" }))).toBeInTheDocument();
    await waitFor(() => expect(asked.at(-1)).toEqual({ day: 29, month: 2, year: 2004 }));
    expect(
      await screen.findByText(fill(P.found_other, { string: "290204", place: "4,321", count: 2 }), { exact: false }),
    ).toBeInTheDocument();
  });

  it("tabulates every example's borders and wait, and where the server found it, 123456 nowhere", async () => {
    renderWithProviders(<PiPage />);
    const table = screen.getByRole("table", { name: E.pi.sweet.table });
    await waitFor(() => expect(within(table).getByText("255,945")).toBeInTheDocument());
    const row = (string: string) => within(table).getByText(string).closest("tr")!;
    expect(within(row("123456")).getByText("–")).toBeInTheDocument();
    expect(within(row("123456")).getByText("1,000,000")).toBeInTheDocument();
    expect(within(row("123456")).getByText(E.pi.sweet.none)).toBeInTheDocument();
    expect(within(row("111111")).getByText("1, 2, 3, 4, 5")).toBeInTheDocument();
    expect(within(row("111111")).getByText("1,111,110")).toBeInTheDocument();
    expect(within(row("121212")).getByText("1,010,100")).toBeInTheDocument();
    expect(within(row("123123")).getByText("1,001,000")).toBeInTheDocument();
    expect(within(row("999999")).getByText("762")).toBeInTheDocument();
  });

  it("previews two searches through the first decimals, the date 230781 found at place 63", () => {
    renderWithProviders(<PiPreview paused />);
    const view = screen.getByRole("img", { name: E.pi.view });
    expect(within(view).getByText("230781")).toBeInTheDocument();
    expect(within(view).getByText("999999")).toBeInTheDocument();
    expect(within(view).getByText(fill(E.pi.view_place, { place: "63" }))).toBeInTheDocument();
  });
});
