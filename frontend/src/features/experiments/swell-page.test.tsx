/**
 * The page of the long waves that come first against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's two readings and the storm they
 * give; the first swell with only one reading; a calm beach before and after; readings too close together; the set
 * close up; the check cases' "Set it up"; and the preview.
 *
 * Nothing moves until the reader presses Start, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SwellPage, SwellPreview } from "./swell-page";

const X = E.swell;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => setSlider(name, value));
const ocean = () => screen.findByRole("img", { name: X.view_ocean });
const setUp = (at: number) =>
  act(() => fireEvent.click(screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) })[at]));

const START = fill(S.both, {
  gap: "24",
  early: "14.8",
  late: "12.4",
  km: "5,160",
  days: "6.2",
  least: "4,950",
  most: "5,390",
});

beforeEach(() => {
  mockExperiments();
});

describe("the long waves that come first", () => {
  it("draws the ocean and both charts, every equation explained, and finds the storm from two readings", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    for (const name of [X.view_arrival, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(START);
    expect(screen.getByText(fill(X.ocean.minute, { s: "12.4" }))).toBeInTheDocument();
  });

  it("has only one reading when the first swell comes, all of 20 s", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    press(X.play.first_swell);
    expect(sliderText(X.play.days)).toMatch(/^3\.71\b/);
    expect(status()).toContain(fill(S.first, { s: "20.0", gap: "24" }));
  });

  it("shows a calm beach before the swell and after it", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    slide(X.play.days, 2);
    expect(status()).toContain(fill(S.calm, { km: "2,698", left: "2,302" }));
    expect(screen.getByText(X.ocean.minute_calm)).toBeInTheDocument();
    slide(X.play.days, 9.5);
    expect(status()).toContain(fill(S.over, { s: "8" }));
    slide(X.play.days, 0);
    expect(status()).toContain(fill(S.start, { km: "5,000" }));
  });

  it("keeps the day inside a nearer storm's days", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    slide(X.play.distance, 1000);
    expect(sliderText(X.play.days)).toMatch(/^2\.00\b/);
    expect(status()).toContain(fill(S.over, { s: "8" }));
  });

  it("says that readings a tenth apart leave the distance open", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    slide(X.play.distance, 15_000);
    slide(X.play.days, 25);
    slide(X.play.gap, 6);
    // 9.0 and 8.9 s: 6 h over a rise of 1/8.9 − 1/9.0.
    expect(status()).toContain("8.9");
    expect(status()).toContain(S.open.slice(S.open.lastIndexOf(". ") + 2));
  });

  it("shows a set close up, where the crest runs twice as fast as the set", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    pick(X.play.view_set);
    expect(screen.getByRole("img", { name: X.view_set })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: X.view_arrival })).toBeNull();
    expect(status()).toContain(fill(S.set, { c: "79", g: "39", min: "2.8" }));
    expect(screen.queryByRole("button", { name: X.play.first_swell })).toBeNull();
  });

  it("sets up Munk's readings and Wikipedia's set", async () => {
    renderWithProviders(<SwellPage />);
    await ocean();
    setUp(2);
    expect(sliderText(X.play.distance)).toMatch(/^14,?350\b/);
    expect(status()).toContain(
      fill(S.both, {
        gap: "96",
        early: "19.0",
        late: "14.0",
        km: "14,350",
        days: "15.2",
        least: "14,060",
        most: "14,660",
      }),
    );
    setUp(4);
    expect(screen.getByRole("img", { name: X.view_set })).toBeInTheDocument();
    expect(sliderText(X.play.set_waves)).toMatch(/^11\.5\b/);
  });

  it("shows only the ocean in the preview, two days after the storm", async () => {
    renderWithProviders(<SwellPreview paused />);
    await ocean();
    expect(screen.getByText(fill(X.ocean.day, { d: "2.0" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
