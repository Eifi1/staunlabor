/**
 * The page of the note the bell does not have against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the three bells, the three partials alone, a
 * bell too small for a strike note; the hum left over; the stroke heard; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so a stroke stands still a second later.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChurchbellPage, ChurchbellPreview } from "./churchbell-page";

const X = E.churchbell;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
const ipswich = fill(S.one, { hz: "362", name: X.partials.prime, near: "324" });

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

describe("the note the bell does not have", () => {
  it("draws the partials, the notes heard and the three bells, every equation explained", async () => {
    renderWithProviders(<ChurchbellPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(ipswich);
    // There is no sound in jsdom, so none can be turned on.
    expect(screen.getByRole("switch")).toBeDisabled();
    expect(screen.getByRole("button", { name: X.play.tone })).toBeDisabled();
  });

  it("keeps the note when only three partials sound, and names two notes for a deep bell", async () => {
    renderWithProviders(<ChurchbellPage />);
    await scene();
    choose(X.play.parts_three);
    expect(status()).toContain(fill(S.three, { a: "723", b: "1,091", c: "1,507", hz: "362" }));
    choose(X.play.parts_all);
    choose(X.play.bell_berlin);
    expect(status()).toContain(fill(S.two, { hz: "457", other: "168" }));
    choose(X.play.bell_freiburg);
    expect(status()).toContain(fill(S.one, { hz: "308", name: X.partials.tierce, near: "346" }));
  });

  it("hears a real partial in a bell made small, where no three are left to choose", async () => {
    renderWithProviders(<ChurchbellPage />);
    await scene();
    typeIn(X.play.shift, X.play.semitones, "24");
    expect(status()).toContain(fill(S.partial, { hz: "1,295" }));
    expect(screen.queryByRole("radio", { name: X.play.parts_three })).not.toBeInTheDocument();
  });

  it("leaves the hum the strongest a second after the stroke", async () => {
    renderWithProviders(<ChurchbellPage />);
    await scene();
    const hum = fill(S.hum, { hum: "202" });
    expect(status()).not.toContain(hum);
    press(X.play.strike);
    expect(sliderText(X.play.time)).toMatch(/^1\b/);
    expect(status()).toContain(`${ipswich} ${hum}`);
  });

  it("sets up the small bell of the listening tests", async () => {
    renderWithProviders(<ChurchbellPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.partial, { hz: "895" }));
  });

  it("previews the bell, no controls", async () => {
    renderWithProviders(<ChurchbellPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
