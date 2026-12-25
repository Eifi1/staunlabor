/**
 * The page `precedence` against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the three buttons, a second loudspeaker too loud, one that disturbs nobody; the check cases' "Set it up"; the
 * switch without Web Audio; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PrecedencePage, PrecedencePreview } from "./precedence-page";
import { swell } from "./precedence-sound";

const X = E.precedence;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: X.view_room });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const says = (text: string) => expect(screen.getByText(text)).toBeInTheDocument();

beforeEach(() => {
  mockExperiments();
});

describe("the first sound that wins", () => {
  it("draws the room and the map, explains every equation, and hears one voice, 3 dB louder", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_map })).toBeInTheDocument();
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(fill(P.status.one, { louder: "3.0" }));
    says(fill(P.critical, { ms: "68" }));
    says(X.scene.one);
  });

  it("hears one voice with a wall beside and in the hall, and an echo from far away", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    press(P.room);
    says(fill(P.status.one, { louder: "1.3" }));
    press(P.hall);
    says(fill(P.status.one, { louder: "7.0" }));
    press(P.far);
    says(fill(P.status.echo));
    says(X.scene.echo);
  });

  it("hears both once the second is ten decibels louder", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    setSlider(P.level, 9.5);
    says(fill(P.status.one, { louder: "10.0" }));
    setSlider(P.level, 10);
    says(fill(P.status.both));
  });

  it("says that an echo ten decibels quieter disturbs nobody, however late", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    press(P.far);
    setSlider(P.level, -10);
    says(fill(P.status.edge));
    says(fill(P.critical_none));
  });

  it("sets up the example with the echo five decibels quieter", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await screen.findByText(fill(P.critical, { ms: "145" }))).toBeInTheDocument();
    expect(sliderText(P.level)).toMatch(/^[-−]5\.0\b/);
  });

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<PrecedencePage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("swells once a syllable and is silent before it begins", () => {
    expect(swell(-1, 5)).toBe(0);
    expect(swell(75, 5)).toBeCloseTo(1, 12);
    expect(swell(180, 5)).toBe(0);
    expect(swell(275, 5)).toBeCloseTo(1, 12);
  });

  it("previews the room, no controls", async () => {
    renderWithProviders(<PrecedencePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
