/**
 * The calendar in the wood, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the match,
 * the whole calendar and the trick's boards, every equation explained; a wood laid, fixed and taken off again; every line of the status
 * with a setting that gives it; other trees; a check's "Set it up"; the search; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TreeringsPage, TreeringsPreview } from "./treerings-page";

const X = E.treerings;
const P = X.play;
/** Hard spaces, and those that keep a number's room, as plain ones. */
const plain = (text: string) => text.replace(/[\u00a0\u2007\u202f\s]+/g, " ").trim();
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_match });
const press = (button: HTMLElement) => act(() => fireEvent.click(button));
const pressed = (name: string) => press(screen.getByRole("button", { name }));
/** Whether the page's own line says all of these: the kit's tiles have status regions of their own. */
const says = (...lines: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(lines.join(" ")));
const lies = (wood: string, year: string, compared: string, t: string) =>
  fill(P.status.lies, { wood, year, compared, t });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the calendar in the wood", () => {
  it("draws the match, the calendar and the trick, every equation explained, and starts at the living tree", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_calendar })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chain })).toBeInTheDocument();
    // Three in the background, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    says(lies("2", "2025", "116", "0.33"), P.status.none);
  });

  it("lays a wood at its best place, fixes it, and takes it off again", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    pressed(P.to_best);
    says(lies("2", "1965", "56", "5.60"), P.status.best);
    expect(sliderText(P.lag)).toMatch(/^60\b/);
    pressed(P.fix);
    expect(screen.getByText(fill(X.match.wood, { wood: "3" }))).toBeInTheDocument();
    pressed(P.undo);
    says(lies("2", "1965", "56", "5.60"), P.status.best);
    expect(screen.getByRole("button", { name: P.undo })).toBeDisabled();
  });

  it("reaches back to 1666 when every wood lies at its best place, and says so", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    for (let wood = 2; wood <= 5; wood += 1) {
      pressed(P.to_best);
      pressed(P.fix);
    }
    says(fill(P.status.done, { year: "1666" }), P.status.right);
    expect(screen.getByRole("button", { name: P.fix })).toBeDisabled();
    pressed(P.again);
    says(lies("2", "2025", "116", "0.33"), P.status.none);
  });

  it("carries a wood laid wrongly on to the end, and says how many lie wrong", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    for (let wood = 2; wood <= 5; wood += 1) pressed(P.fix);
    const truth = { wrong: "4", of: "4", truth: "1666" };
    says(fill(P.status.done, { year: "1906" }), fill(P.status.wrong, truth));
  });

  it("warns where even the best place is weak", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    // From the seventh forest to the eleventh, whose second wood reaches 3.41 at most.
    for (let forest = 8; forest <= 11; forest += 1) pressed(P.another);
    pressed(P.to_best);
    says(lies("2", "1965", "56", "3.41"), P.status.weak);
  });

  it("says where a t of 3.5 and more is not the best", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    // The eighth forest: 3.53 three years beside the right place.
    pressed(P.another);
    setSlider(P.lag, 63);
    says(lies("2", "1962", "53", "3.53"), P.status.chance);
  });

  it("sets up a check's whole calendar, and keeps the overlap below the rings", async () => {
    renderWithProviders(<TreeringsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[5]);
    says(fill(P.status.done, { year: "1666" }), P.status.right);
    setSlider(P.rings, 60);
    expect(sliderText(P.overlap)).toMatch(/^40\b/);
  });

  it("slides the wood along the calendar and rests at the best place", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    // A cancelled frame must not come, or the wood slides on after its rest.
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames.length = 0;
    });
    renderWithProviders(<TreeringsPage />);
    await scene();
    press(screen.getByRole("button", { name: /^(start|run)$/i }));
    let now = 0;
    // 91 places at 30 a second are three seconds.
    for (let i = 0; i < 120; i += 1) {
      now += 40;
      act(() => frames.splice(0).forEach((frame) => frame(now)));
    }
    says(lies("2", "1965", "56", "5.60"), P.status.best);
  }, 60_000);

  it("previews the match, no controls", async () => {
    renderWithProviders(<TreeringsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
