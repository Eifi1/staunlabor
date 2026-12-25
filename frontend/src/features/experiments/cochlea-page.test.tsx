/**
 * The page of the piano in the ear against a mocked engine whose defaults are
 * the real engine's (`src/test/experiments.ts`): the membrane, the coil and the
 * trick, every equation explained; two tones apart, two in one filter and
 * one alone; an octave down; the amplifier out of work; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CochleaPage, CochleaPreview } from "./cochlea-page";
import { useTried } from "./tried";

const C = E.cochlea;
const S = C.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(status()).toContain(fill(line, values)));
const view = () => screen.findByRole("img", { name: C.view_membrane });
const press = (element: HTMLElement) => act(() => fireEvent.click(element));
/** The page's figure under this label, its value with its unit. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the piano in the ear", () => {
  it("draws the membrane, the coil and the trick, every equation explained, and starts with an octave", async () => {
    renderWithProviders(<CochleaPage />);
    expect(await view()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_coil })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.far, { apart: "4.06", filters: "4.7" });
    expect(tile(C.play.key)).toContain("49");
  });

  it("goes down an octave at a time, and stops before 20 Hz", async () => {
    renderWithProviders(<CochleaPage />);
    await view();
    const lower = screen.getByRole("button", { name: C.play.lower });
    for (let i = 0; i < 4; i++) press(lower);
    expect(sliderText(C.play.tone)).toContain("27.5");
    expect(tile(C.play.key)).toContain("1");
    expect(lower).toBeDisabled();
  });

  it("tells two tones in one filter from one alone", async () => {
    renderWithProviders(<CochleaPage />);
    await view();
    setSlider(`${C.play.second} (${C.play.semitones})`, "2");
    await says(S.near, { apart: "0.64" });
    setSlider(`${C.play.second} (${C.play.semitones})`, "0");
    await says(S.one, { hz: "440", place: "25.8" });
    expect(screen.queryByText(C.play.apart)).not.toBeInTheDocument();
  });

  it("lowers the hill without the amplifier", async () => {
    renderWithProviders(<CochleaPage />);
    await view();
    press(screen.getByRole("radio", { name: C.play.amplifier_off }));
    await says(`${fill(S.far, { apart: "4.06", filters: "4.7" })} ${fill(S.off, { height: "10" })}`);
    expect(tile(C.play.height)).toContain("10");
  });

  it("sets up the implant's tone and the least audible step", async () => {
    renderWithProviders(<CochleaPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[0]);
    await waitFor(() => expect(sliderText(C.play.tone)).toContain("513"));
    expect(tile(C.play.place)).toContain("25.0");
    press(buttons[3]);
    await waitFor(() => expect(tile(C.play.cells)).toContain("2.3"));
  });

  it("previews the membrane alone, no controls", async () => {
    renderWithProviders(<CochleaPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
