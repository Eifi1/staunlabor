/**
 * The page of the satellites and the phone's clock against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the drawings, every equation explained; two rings
 * that cross at the wrong place and tell nothing; the third that misses until the clock is right;
 * the phone's own reckoning; another phone; a satellite taken by hand; rings too short to meet;
 * the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GpsPage, GpsPreview } from "./gps-page";

const X = E.gps;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const sky = () => screen.findByRole("img", { name: X.view_sky });
const satellite = (number: string) => fill(X.play.satellite, { number });

beforeEach(() => {
  mockExperiments();
});

describe("four clocks in the sky", () => {
  it("draws the sky and the trick's line, every equation explained, and starts with two satellites", async () => {
    renderWithProviders(<GpsPage />);
    await sky();
    expect(screen.getByRole("img", { name: X.view_miss })).toBeInTheDocument();
    // Four in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(X.play.status.two, { off: "1,466" }));
    expect(screen.getByRole("button", { name: X.play.reckon })).toBeDisabled();
    expect(screen.queryByRole("img", { name: X.view_fixes })).not.toBeInTheDocument();
    setSlider(X.play.taken, "3");
    expect(status()).toContain(X.play.status.two_right);
  });

  it("lets the third ring miss until the clock is put right, by hand or by reckoning", async () => {
    renderWithProviders(<GpsPage />);
    await sky();
    pick(X.play.heard_three);
    expect(status()).toContain(fill(X.play.status.open, { off: "1,466", miss: "564" }));
    expect(screen.getByRole("img", { name: X.view_fixes }).querySelectorAll("circle")).toHaveLength(200);
    setSlider(X.play.taken, "2.9");
    expect(status()).toContain(fill(X.play.status.open, { off: "50", miss: "20" }));
    press(X.play.reckon);
    expect(status()).toContain(fill(X.play.status.met_fast, { ms: "3.0" }));
    expect(sliderText(X.play.taken)).toMatch(/^3/);
  });

  it("gives another phone a clock of its own, nothing taken off it", async () => {
    const chance = vi.spyOn(Math, "random").mockReturnValue(0.25);
    renderWithProviders(<GpsPage />);
    await sky();
    pick(X.play.heard_three);
    press(X.play.reckon);
    press(X.play.random);
    expect(sliderText(X.play.taken)).toMatch(/^0/);
    press(X.play.reckon);
    // 1 + ⌊0.25 · 41⌋/10 = 2.0 ms, and below a half it is slow.
    expect(status()).toContain(fill(X.play.status.met_slow, { ms: "2.0" }));
    chance.mockRestore();
  });

  it("keeps the satellites apart, and says when the rings are too short to meet", async () => {
    renderWithProviders(<GpsPage />);
    await sky();
    pick(X.play.heard_three);
    setSlider(satellite("3"), "60");
    expect(sliderText(satellite("3"))).toMatch(/^37/);
    setSlider(satellite("3"), "0");
    setSlider(satellite("1"), "-60");
    setSlider(satellite("2"), "60");
    press(X.play.reckon);
    expect(status()).toContain(fill(X.play.status.met_fast, { ms: "3.0" }));
    setSlider(X.play.taken, "5");
    expect(status()).not.toContain(X.play.status.apart);
    vi.spyOn(Math, "random").mockReturnValue(0);
    press(X.play.random);
    setSlider(X.play.taken, "5");
    expect(status()).toContain(X.play.status.apart);
    vi.restoreAllMocks();
  });

  it("sets up the check cases with all three satellites", async () => {
    renderWithProviders(<GpsPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.heard_three })).toBeChecked());
    expect(sliderText(satellite("2"))).toMatch(/^40/);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.jitter)).toMatch(/^1/);
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<GpsPreview paused />);
    await sky();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
