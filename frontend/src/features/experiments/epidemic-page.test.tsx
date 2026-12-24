/**
 * The flu in the boarding school's page against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the board, the course and
 * the trick's drawing, every equation explained; one boy ill and 762 who can
 * catch it; the wave to its end, 744 ill and 19 never after 23.8 days; 74 %
 * vaccinated holding off any wave; "As in 1978" setting the school's flu back;
 * the half-vaccinated case's "Set it up"; and the preview.
 *
 * The twin waits for its first action; once it runs, its days move at one a
 * second, so the tests read the status at the start or at the wave's end.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EpidemicPage, EpidemicPreview } from "./epidemic-page";

const P = E.epidemic;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the day's state of the wave, or how it ended. */
const status = () =>
  screen.getAllByRole("status").find((element) => /ill|wave/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const school = () => screen.findByRole("img", { name: P.view_school });

beforeEach(() => {
  mockExperiments();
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

describe("the flu in the boarding school", () => {
  it("draws the board, the course and the trick, every equation explained, one boy ill", async () => {
    renderWithProviders(<EpidemicPage />);
    await school();
    expect(screen.getByRole("img", { name: P.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(P.play.status.start, { s: "762", r: "3.77" }));
    expect(screen.getByText(P.model.sir_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.peak_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.final_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(P.trick.marked, { n: "97" }))).toBeInTheDocument();
  });

  it("runs to the end: 744 were ill and 19 never, over after 23.8 days", async () => {
    renderWithProviders(<EpidemicPage />);
    await school();
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.over, { over: "23.8", caught: "744", never: "19" })));
    expect(screen.getByRole("button", { name: P.play.to_end })).toBeDisabled();
  });

  it("74 % vaccinated hold off any wave; “As in 1978” sets the school's flu back", async () => {
    renderWithProviders(<EpidemicPage />);
    await school();
    setSlider(P.play.vaccinated, "74");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.none, { r: "0.98", herd: "73.4" })));
    press(P.play.school);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.start, { s: "762", r: "3.77" })));
  });

  it("sets up the half-vaccinated case: 292 ill and 90 never", async () => {
    renderWithProviders(<EpidemicPage />);
    await school();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    press(P.play.to_end);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.over, { over: "37.4", caught: "292", never: "90" })));
  });

  it("previews the school's flu, no controls", async () => {
    renderWithProviders(<EpidemicPreview paused />);
    expect(await school()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
