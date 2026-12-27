/**
 * The page of the car that backs into a gap against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the first way in that bumps the car in front; the line
 * that fits; the smallest gap, for both cars; a gap too short; the kerb and the car behind; a check case's "Set it up"; the
 * preview.
 *
 * Read for a reader who asked for reduced motion, for whom a set line shows its end at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ParkingPage, ParkingPreview } from "./parking-page";

const X = E.parking;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    // The testing library reads a non-breaking space on the page as a plain one.
    .replaceAll("\u00a0", " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const parked = (kerb: string, ahead: string, behind: string) => fill(P.status.parked, { kerb, ahead, behind });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the car that backs into a gap", () => {
  it("waits beside the row, both drawings there and every equation explained", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(P.status.waiting)).toBeInTheDocument();
    expect(screen.getByText(X.drawing.to_kerb)).toBeInTheDocument();
  });

  it("bumps the car in front on the first way in, and says the gap was long enough", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    setSlider(P.way, "30");
    expect(await screen.findByText(P.status.first)).toBeInTheDocument();
    setSlider(P.way, "60");
    expect(await screen.findByText(P.status.second)).toBeInTheDocument();
    setSlider(P.way, "100");
    expect(await screen.findByText(P.status.front)).toBeInTheDocument();
    expect(sliderText(P.way)).toMatch(/^73/);
  });

  it("parks on the line that fits", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    press(P.fit);
    expect(await screen.findByText(parked("20", "1.94", "0.28"))).toBeInTheDocument();
    expect(sliderText(P.angle)).toMatch(/^44\.5/);
  });

  it("finds the smallest gap for the compact and the tiny car, and a shorter one too short", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    press(P.least);
    expect(await screen.findByText(parked("20", "1.67", "0.00"))).toBeInTheDocument();
    expect(sliderText(P.gap)).toMatch(/^5\.95/);
    setSlider(P.gap, "5.8");
    press(P.fit);
    expect(await screen.findByText(fill(P.status.short, { cm: "15" }))).toBeInTheDocument();
    pick(P.small);
    press(P.least);
    expect(await screen.findByText(parked("20", "1.25", "0.00"))).toBeInTheDocument();
    expect(sliderText(P.gap)).toMatch(/^3\.95/);
  });

  it("ends at the kerb, at the car behind, or far from the kerb on lines that do not fit", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    setSlider(P.way, "100");
    setSlider(P.ahead, "-1");
    setSlider(P.angle, "36");
    expect(await screen.findByText(fill(P.status.far, { kerb: "0.96" }))).toBeInTheDocument();
    setSlider(P.angle, "45");
    expect(await screen.findByText(P.status.behind)).toBeInTheDocument();
    setSlider(P.angle, "54");
    expect(await screen.findByText(P.status.kerb)).toBeInTheDocument();
  });

  it("widens the turning circle for a wheelbase that no longer fits it", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    pick(P.small);
    setSlider(P.wheelbase, "3.2");
    expect(sliderText(P.circle)).toMatch(/^8\.4/);
  });

  it("sets a check case up: the compact car in its smallest gap", async () => {
    renderWithProviders(<ParkingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByText(parked("20", "1.67", "0.00"))).toBeInTheDocument();
  });

  it("previews the car at its start, no controls", async () => {
    renderWithProviders(<ParkingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
