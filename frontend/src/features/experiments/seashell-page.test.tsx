/**
 * The page `seashell` against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the three buttons and what they make of the noise; the two shapes; a quiet room; the rocking that a hand on
 * the gap ends; a check case's "Set it up"; the switch without Web Audio; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeashellPage, SeashellPreview } from "./seashell-page";

const X = E.seashell;
const P = X.play;
const S = P.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const vessel = () => screen.findByRole("img", { name: X.view_ear });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const says = (line: string) => expect(status()).toHaveTextContent(line);
const SHELL = fill(S.many, { tones: "4", hz: "313", db: "12.1" });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the sea in the shell", () => {
  it("draws the shell at the ear and explains every equation", async () => {
    renderWithProviders(<SeashellPage />);
    const drawing = await vessel();
    for (const name of [X.view_bands, X.view_vessels]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(SHELL);
    expect(drawing).toHaveTextContent(X.scene.coiled);
  });

  it("hears two tones in the cup, which has no coil, and four in the shell again", async () => {
    renderWithProviders(<SeashellPage />);
    const drawing = await vessel();
    press(P.pictures.cup);
    says(fill(S.many, { tones: "2", hz: "355", db: "25.4" }));
    expect(drawing).not.toHaveTextContent(X.scene.coiled);
    press(P.pictures.shell);
    says(SHELL);
  });

  it("hears nothing in the silent room, with the same curve", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    press(P.pictures.silent);
    says(fill(S.silent, { hz: "313", db: "12.1" }));
    expect(sliderText(P.sliders.room_db)).toMatch(/^[-−]12\.4/);
  });

  it("changes the shape alone, the size stays", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    choose(P.vessels.cup);
    expect(sliderText(P.sliders.length_cm)).toMatch(/^45\b/);
    says(fill(S.many, { tones: "7", hz: "161", db: "26.6" }));
  });

  it("stands once the reader is in the gap's field, or the next frame would type over him", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => screen.getByRole("textbox", { name: new RegExp(P.sliders.opening_cm2) }).focus());
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("rocks at the ear until a hand takes the gap", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    const before = sliderText(P.sliders.opening_cm2);
    act(() => fireEvent.click(screen.getByRole("button", { name: /^start$/i })));
    await waitFor(() => expect(sliderText(P.sliders.opening_cm2)).not.toBe(before), { timeout: 60_000 });
    setSlider(P.sliders.opening_cm2, 6);
    says(fill(S.many, { tones: "4", hz: "331", db: "9.8" }));
    expect(screen.queryByRole("button", { name: /^pause$/i })).not.toBeInTheDocument();
  }, 180_000);

  it("sets up the example with the short cup", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.sliders.length_cm)).toMatch(/^5\b/));
    expect(screen.getByRole("radio", { name: P.vessels.cup })).toBeChecked();
  });

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<SeashellPage />);
    await vessel();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the shell, no controls", async () => {
    renderWithProviders(<SeashellPreview paused />);
    expect(await vessel()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
