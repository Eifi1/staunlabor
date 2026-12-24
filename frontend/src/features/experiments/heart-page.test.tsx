/**
 * The pulse in the artery's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the heart, the pressure chart and
 * the trick's drawing, every equation explained; the steady beat's 116 over 75;
 * stiff arteries and three elements as the next beat's heart, the pressure
 * settling towards them; an empty aorta filling from naught; a check case's
 * "Set it up"; and the preview.
 *
 * The twin starts paused here (the test asks for reduced motion), so the tests
 * read the status as a press leaves it, before any frame has run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeartPage, HeartPreview } from "./heart-page";

const P = E.heart;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the beat as it stands. */
const status = () =>
  screen.getAllByRole("status").find((element) => /mmHg/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_heart });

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

describe("the pulse in the artery", () => {
  it("draws the heart, the pressure and the trick, every equation explained, beating at 116 over 75", async () => {
    renderWithProviders(<HeartPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_pressure })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Six in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.steady, { sys: "116", dia: "75" }));
    expect(screen.getByText(P.model.decay_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.model.stored_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.computed.map_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(P.trick.back, { ml: "43.3" }))).toBeInTheDocument();
  });

  it("stiff arteries beat next at 152 over 71; the pressure settles towards 72 at a beat's start", async () => {
    renderWithProviders(<HeartPage />);
    await scene();
    press(P.play.stiff);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.settling, { p: "75", target: "72" })));
    expect(screen.getByText("152")).toBeInTheDocument();
    expect(screen.getByText("71")).toBeInTheDocument();
    press(P.play.young);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.steady, { sys: "116", dia: "75" })));
  });

  it("three elements raise the pulse to 123 over 70, the mean staying 94.5", async () => {
    renderWithProviders(<HeartPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.three })));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.settling, { p: "75", target: "70" })));
    expect(screen.getByText("123")).toBeInTheDocument();
    expect(screen.getByText("94.5")).toBeInTheDocument();
  });

  it("empties the aorta: the next beat starts from naught", async () => {
    renderWithProviders(<HeartPage />);
    await scene();
    press(P.play.empty);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.settling, { p: "0", target: "75" })));
  });

  it("sets up a check case's heart, beating steadily", async () => {
    renderWithProviders(<HeartPage />);
    await scene();
    press(P.play.stiff);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(P.play.status.steady, { sys: "116", dia: "75" })));
  });

  it("previews the beating heart, no controls", async () => {
    renderWithProviders(<HeartPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
