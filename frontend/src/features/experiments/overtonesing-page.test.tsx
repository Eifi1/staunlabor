/**
 * The page `overtonesing` against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the three buttons, a drone too low; the tune started and taken over; a check case's "Set it up"; the switch
 * without Web Audio; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OvertonesingPage, OvertonesingPreview } from "./overtonesing-page";

const X = E.overtonesing;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: X.view_song });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const says = (text: string) => expect(screen.getByText(text)).toBeInTheDocument();

beforeEach(() => {
  mockExperiments();
});

describe("two notes from one mouth", () => {
  it("draws the mouth and the notes, explains every equation, and lifts the eighth partial out", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_notes })).toBeInTheDocument();
    // Two in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(P.status.two, { partial: "8", lead: "17.4" }));
    says(fill(X.scene.melody, { partial: "8" }));
  });

  it("sings a vowel, two notes, and one between two partials", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    press(P.vowel);
    says(fill(P.status.vowel));
    expect(screen.queryByText(fill(X.scene.melody, { partial: "10" }))).not.toBeInTheDocument();
    press(P.two);
    says(fill(P.status.two, { partial: "8", lead: "17.4" }));
    press(P.miss);
    says(fill(P.status.miss, { partial: "8", lead: "3.9" }));
  });

  it("finds a low drone's partials too close together", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    setSlider(P.pitch, 100);
    setSlider(P.target, 800);
    says(fill(P.status.miss, { partial: "8", lead: "9.3" }));
  });

  it("waits with the tune for its button, and stops it when the reader takes over", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    press(P.vowel);
    press("Start");
    // The tune's first note, whatever stood there before.
    says(fill(P.status.two, { partial: "8", lead: "17.4" }));
    expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
    setSlider(P.target, 1800);
    says(fill(P.status.two, { partial: "12", lead: "19.9" }));
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("sets up the example with the singers' drone", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(fill(P.status.two, { partial: "10", lead: "20.6" }))).toBeInTheDocument();
    expect(sliderText(P.pitch)).toMatch(/^164\b/);
  });

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<OvertonesingPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the tune, no controls", async () => {
    renderWithProviders(<OvertonesingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
