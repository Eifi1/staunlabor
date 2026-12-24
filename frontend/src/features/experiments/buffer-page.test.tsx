/**
 * The blood buffer's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three glasses and the trick's drawing, every
 * equation explained; one drop that sours the water alone; the lid sour at drop 59,
 * the lung at 357, all three once the bicarbonate is spent; the breath that moves the
 * lung's glass only; the sprint; the check cases' "Set it up"; the preview.
 *
 * The run itself is not waited for: the buttons and the sliders let the drops fall.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BufferPage, BufferPreview } from "./buffer-page";

const T = E.buffer;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").find((element) => /acid|Drops/.test(element.textContent ?? ""));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(status()).toHaveTextContent(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const liquid = (vessel: string) => screen.getByTestId(`liquid-${vessel}`).getAttribute("fill");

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

describe("the blood that does not turn sour so easily", () => {
  it("draws the glasses and the trick, every equation explained, no acid yet", async () => {
    renderWithProviders(<BufferPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start, { water: "6.81", lid: "7.40" });
    expect(screen.queryByTestId("leaving")).not.toBeInTheDocument();
    for (const line of [T.model.lid_numbers, T.model.lungs_numbers, T.model.sprint, T.sweet.trick, T.sweet.body]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it("sours the water with one drop, and neither buffer", async () => {
    renderWithProviders(<BufferPage />);
    await scene();
    const [water, lungs] = [liquid("water"), liquid("lungs")];
    press(T.play.one);
    await says(S.neither, { n: "1", water: "4.30", lid: "7.38", lungs: "7.40" });
    expect(liquid("water")).not.toBe(water);
    // Its colour moves by less than the eye sees.
    expect(lungs).toMatch(/^rgb\(88 184 190\)$/);
    expect(screen.getByTestId("leaving")).toBeInTheDocument();
  });

  it("turns the lid's glass sour at drop 59, the lung's at 357, and all once the bicarbonate is spent", async () => {
    renderWithProviders(<BufferPage />);
    await scene();
    setSlider(T.play.drops, "58");
    await says(S.neither, { n: "58", water: "2.54", lid: "6.81", lungs: "7.35" });
    press(T.play.one);
    await says(S.lid, { n: "59", lid_drop: "59", lid: "6.81", lungs: "7.34", lungs_drop: "357" });
    setSlider(T.play.drops, "357");
    await says(S.both, { n: "357", lungs_drop: "357", lungs: "6.81", lid: "5.61" });
    setSlider(T.play.drops, "600");
    await says(S.spent, { n: "600", water: "1.52", lid: "2.22", lungs: "2.22" });
    expect(screen.getByRole("button", { name: T.play.one })).toBeDisabled();
  });

  it("moves the lung's glass by the breath alone", async () => {
    renderWithProviders(<BufferPage />);
    await scene();
    setSlider(T.play.breath, "20");
    await says(S.breath, { lungs: "7.70", lid: "7.40" });
    setSlider(T.play.breath, "40");
    await says(S.start, { water: "6.81", lid: "7.40" });
  });

  it("sets the sprint, and the check cases", async () => {
    renderWithProviders(<BufferPage />);
    await scene();
    press(T.play.sprint);
    await says(S.lid, { n: "273", lid_drop: "59", lid: "5.94", lungs: "7.14", lungs_drop: "384" });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(S.lid, { n: "200", lid_drop: "59", lid: "6.20", lungs: "7.17", lungs_drop: "357" });
    act(() => fireEvent.click(buttons[5]));
    await says(S.lid, { n: "328", lid_drop: "59", lid: "5.74", lungs: "7.01", lungs_drop: "384" });
  });

  it("previews the glasses with drops in them, no controls", async () => {
    renderWithProviders(<BufferPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(liquid("water")).not.toBe(liquid("lungs"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
