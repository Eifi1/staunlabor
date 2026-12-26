/**
 * The page of the bird that keeps its home clock against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the same first course by three compasses; the
 * course to the goal found; the wind; Alaska; the nights on faked frames; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MigrationbirdPage, MigrationbirdPreview } from "./migrationbird-page";

const X = E.migrationbird;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
/** A status line filled in: whole numbers as the page writes them, English. */
const said = (line: string, values: Record<string, number>) =>
  plain(
    Object.entries(values).reduce(
      (text, [key, value]) => text.replace(`{{${key}}}`, formatNumber(value, 0, "en")),
      line,
    ),
  );
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const globe = () => screen.findByRole("img", { name: X.view_globe });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the bird that keeps its home clock", () => {
  it("draws both ways twice and the two dials, every equation explained, and lands far to the east by the stars", async () => {
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    for (const name of [X.view_map, X.view_clock]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(said(S.east, { nights: 43, flown: 8589, beside: 4727 }));
  });

  it("comes close to the goal on the same course by the clock of home, and to the pole by the sunset", async () => {
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    pick(P.compasses.home_clock);
    expect(status()).toContain(said(S.there, { nights: 33, flown: 6638, beside: 161, shortest: 6672 }));
    pick(P.compasses.sunset);
    expect(status()).toContain(said(S.pole, { nights: 71 }));
  });

  it("finds the course to the goal, from which the wind carries the bird away", async () => {
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    press(P.aim);
    expect(sliderText(P.course)).toMatch(/^155\.2/);
    expect(status()).toContain(plain(S.there.split("{{nights}}")[0]));
    typeIn(`${P.wind} (${P.wind_unit})`, "20");
    expect(status()).toContain(said(S.east, { nights: 34, flown: 7046, beside: 990 }));
  });

  it("sets the course of the shortest way on the other journey, and says when a flight never gets south", async () => {
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    typeIn(`${P.course} (°)`, "90");
    expect(status()).toContain(said(S.lost, { nights: 100 }));
    pick(P.journeys.alaska);
    expect(sliderText(P.course)).toMatch(/^354\.6/);
    expect(status()).toContain(said(S.pole, { nights: 13 }));
  });

  it("flies night by night, and shows the whole flight once it has landed", async () => {
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    // Only one loop asks for frames here: calling one off empties the queue, or the landed bird would set out again.
    vi.stubGlobal("cancelAnimationFrame", () => {
      waiting = [];
    });
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    // The kit's word for an animation that has not begun.
    press("Start");
    pass(10);
    expect(status()).toMatch(new RegExp(plain(S.flying).replace("{{night}}", "\\d+").replace("{{course}}", "135")));
    pass(140);
    expect(status()).toContain(said(S.east, { nights: 43, flown: 8589, beside: 4727 }));
  }, 60_000);

  it("sets up the flights of its check cases", async () => {
    renderWithProviders(<MigrationbirdPage />);
    await globe();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.course)).toMatch(/^195\.7/);
    expect(screen.getByRole("radio", { name: P.compasses.sunset })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.wind)).toMatch(/^20/);
    expect(screen.getByRole("radio", { name: P.compasses.stars })).toBeChecked();
  });

  it("previews the globe, no controls", async () => {
    renderWithProviders(<MigrationbirdPreview paused />);
    expect(await globe()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
