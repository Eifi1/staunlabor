/**
 * The page of one voice against the orchestra against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the two drawings, every equation explained; the voice drowned at first, three partials out of
 * the orchestra with the resonances drawn together, and out at the bottom when it is merely louder; the sound off until asked;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SingersformantPage, SingersformantPreview } from "./singersformant-page";

const T = E.singersformant;
const P = T.play;
const S = P.status;
const says = (line: string, db: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line.replace("{{db}}", db)),
  );
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: T.view_spectrum });

beforeEach(() => {
  mockExperiments();
});

describe("one voice against the orchestra", () => {
  it("draws the spectrum and the trick, every equation explained, the voice under the orchestra at first", async () => {
    renderWithProviders(<SingersformantPage />);
    await scene();
    expect(await screen.findByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(12));
    await says(S.none, "3.0");
    expect(screen.getByRole("radio", { name: P.ways.speaking })).toBeChecked();
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("lifts the voice out above 2 kHz when the resonances are drawn together", async () => {
    renderWithProviders(<SingersformantPage />);
    await scene();
    pick(P.ways.singing);
    await says(S.high, "3.7");
    expect(sliderText(P.span_hz)).toMatch(/^600\b/);
    expect(sliderText(P.centre_hz)).toMatch(/^2,?800\b/);
    // Another note, and none of its partials falls on the hump.
    setSlider(P.pitch_hz, "262");
    await says(S.none, "0.7");
    pick(P.ways.speaking);
    expect(sliderText(P.span_hz)).toMatch(/^2,?000\b/);
  });

  it("lets a merely louder voice out below 2 kHz first, then everywhere", async () => {
    renderWithProviders(<SingersformantPage />);
    await scene();
    setSlider(P.voice_db, "94");
    await says(S.low, "4.0");
    setSlider(P.voice_db, "100");
    await says(S.both, "10.0");
    setSlider(P.orchestra_db, "70");
    await says(S.both, "30.0");
  });

  it("names neither way once a resonance is moved by hand", async () => {
    renderWithProviders(<SingersformantPage />);
    await scene();
    setSlider(P.span_hz, "1200");
    expect(screen.getByRole("radio", { name: P.ways.speaking })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: P.ways.singing })).not.toBeChecked();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SingersformantPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.high, "3.7");
    act(() => fireEvent.click(buttons[0]));
    await says(S.none, "3.0");
  });

  it("previews the spectrum, no controls", async () => {
    renderWithProviders(<SingersformantPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
