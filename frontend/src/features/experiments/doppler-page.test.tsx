/**
 * Doppler and the sonic boom's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the car passing, the note
 * heard as it comes and as it goes, the answer held back until it has passed,
 * the car faster than sound, the listener on the road, the sound left off, and
 * the check cases' "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DopplerPage } from "./doppler-page";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const D = E.doppler;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
/** A status sentence with its figures, a thousand written as the locale groups it. */
const sentence = (text: string, values: Record<string, string>) =>
  new RegExp(
    `^${fill(text, values)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/(\d)(\d{3}(?:\\\.|\b))/g, "$1[,’']?$2")}$`,
  );

/** Stops the clock where a check case puts it, by the case's own button. */
async function setUp(index: number) {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
}

describe("Doppler and the sonic boom", () => {
  it("draws the road from above and the pitch over time, every equation explained, the sound off", async () => {
    renderWithProviders(<DopplerPage />);
    expect(await screen.findByRole("img", { name: D.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: D.pitch_view })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    // No Web Audio in the test runner: the switch is off and says why.
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    expect(screen.queryByRole("slider", { name: D.play.volume })).not.toBeInTheDocument();
    expect(sliderText(D.play.speed)).toMatch(/^100\b/);
  });

  it("hears the horn higher as the car comes straight on, lower as it goes, and holds the passing note back", async () => {
    renderWithProviders(<DopplerPage />);
    await screen.findByRole("img", { name: D.view });
    // The passing note is the question: not shown until tried or asked.
    expect(screen.queryByText(D.figures.passing)).not.toBeInTheDocument();
    await setUp(0);
    expect(await screen.findByText(sentence(D.play.higher, { hz: "1466.7", tone: "440.0" }))).toBeInTheDocument();
    await setUp(1);
    expect(await screen.findByText(sentence(D.play.lower, { hz: "258.8", tone: "440.0" }))).toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(D.figures.passing)).toBeInTheDocument();
  });

  it("hears the horn's own note from the closest point, d/c after the car passed", async () => {
    renderWithProviders(<DopplerPage />);
    await screen.findByRole("img", { name: D.view });
    await setUp(3);
    expect(await screen.findByText(fill(D.play.same, { hz: "440.0" }))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(D.change.distance)).toMatch(/^20\b/));
  });

  it("hears nothing faster than sound until the cone, then the boom, and draws the cone's angle", async () => {
    renderWithProviders(<DopplerPage />);
    await screen.findByRole("img", { name: D.view });
    await setUp(5);
    expect(await screen.findByText(D.play.boom)).toBeInTheDocument();
    expect(screen.getAllByText(/^41\.8/).length).toBeGreaterThan(0);
    await setUp(4);
    // 0.25 s after the car passed: 184.2 Hz from going, 888.2 Hz from coming.
    expect(await screen.findByText(sentence(D.play.two, { going: "184.2", coming: "888.2" }))).toBeInTheDocument();
  });

  it("stands the listener on the road and moves the car's speed with its slider", async () => {
    renderWithProviders(<DopplerPage />);
    await screen.findByRole("img", { name: D.view });
    setSlider(D.change.distance, "0");
    await waitFor(() => expect(sliderText(D.change.distance)).toMatch(/^0\b/));
    setSlider(D.play.speed, "1500");
    await waitFor(() => expect(sliderText(D.play.speed)).toMatch(/^1[,’']?500\b/));
    // Faster than sound the build names the cone; below it, the interval.
    expect(screen.getByText(D.figures.cone)).toBeInTheDocument();
  });
});
