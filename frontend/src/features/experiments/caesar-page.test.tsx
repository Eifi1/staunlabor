/**
 * Caesar's shift against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the wheel, the trick's chart and every equation
 * explained, Kafka's first lines cracked at Caesar's shift; the letters cut to
 * five, seven and eight (wrong, wrong, right), as the port cracks them (held to
 * the engine by `simulate.test.ts`); English and a text of one's own; a
 * thousand random texts, nine in ten from 13 letters; the check cases' "Set it
 * up", the run of 10,000 at one letter; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CaesarPage, CaesarPreview } from "./caesar-page";
import { useTried } from "./tried";

const C = E.caesar;
const P = C.play;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The line under the drawings. */
const status = () => screen.getAllByRole("status").find((s) => s.textContent?.length)?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const ready = () => screen.findByRole("img", { name: C.view_wheel });
/** A figure tile's text, found by its label. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("Caesar's shift", () => {
  it("draws the wheel and the charts, every equation explained, and cracks Kafka's first lines at shift 3", async () => {
    renderWithProviders(<CaesarPage />);
    await ready();
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(fill(P.status.right, { n: 334, guess: 3 }));
    expect(screen.getByRole("img", { name: C.view_chi })).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(C.run.empty)).toBeInTheDocument();
    expect(screen.getAllByText(/^DOV JUHJRU VDPVD/)).not.toHaveLength(0);
  });

  it("is wrong with five and seven letters, right from the eighth", async () => {
    renderWithProviders(<CaesarPage />);
    await ready();
    setSlider(P.used, 5);
    await waitFor(() => expect(status()).toBe(fill(P.status.wrong, { n: 5, guess: 1, shift: 3 })));
    setSlider(P.used, 7);
    await waitFor(() => expect(status()).toBe(fill(P.status.wrong, { n: 7, guess: 1, shift: 3 })));
    setSlider(P.used, 8);
    await waitFor(() => expect(status()).toBe(fill(P.status.right, { n: 8, guess: 3 })));
    press(P.all);
    await waitFor(() => expect(sliderText(P.used)).toMatch(/^334\b/));
  });

  it("takes Austen's first lines in English, and a text of one's own", async () => {
    renderWithProviders(<CaesarPage />);
    await ready();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.languages.en })));
    await waitFor(() => expect(status()).toBe(fill(P.status.right, { n: 302, guess: 3 })));
    act(() => fireEvent.change(screen.getByRole("textbox", { name: P.text }), { target: { value: "Ab, 12!" } }));
    await waitFor(() => expect(sliderText(P.used)).toMatch(/^2\b/));
    expect(screen.getByText(P.text_hint)).toBeInTheDocument();
    press(P.sample);
    await waitFor(() => expect(status()).toBe(fill(P.status.right, { n: 302, guess: 3 })));
  });

  it("cracks a thousand random German texts: half from 5 letters, nine in ten from 13", async () => {
    renderWithProviders(<CaesarPage />);
    await ready();
    press(C.run.run);
    await waitFor(() => expect(tile(C.run.nine_from)).toContain("13"));
    expect(tile(C.run.even_from)).toContain("5");
    expect(tile(C.run.count)).toContain("1,000");
  });

  it("sets up the cases: Wikipedia's example, then 10,000 texts at one letter", async () => {
    renderWithProviders(<CaesarPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getAllByText("QEB NRFZH YOLTK CLU GRJMP LSBO QEB IXWV ALD")).not.toHaveLength(0));
    expect(status()).toBe(fill(P.status.right, { n: 35, guess: 23 }));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(tile(fill(C.run.at_used, { n: 1 }))).toContain("17.66"));
    expect(tile(C.run.nine_from)).toContain("14");
    expect(screen.getByRole("radio", { name: P.languages.de })).toBeChecked();
  });

  it("previews the wheel turning, no controls", async () => {
    renderWithProviders(<CaesarPreview paused />);
    expect(await screen.findByRole("img", { name: C.view_wheel })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
