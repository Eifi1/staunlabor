/**
 * Steps that turn into music, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * ladder, the tone's chart and the trick's bars, every equation explained; the switches and what stands at the output; every line of
 * the status with a setting that gives it; another count of digits; a check's "Set it up"; the run; the sound off until switched on;
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NumbersoundPage, NumbersoundPreview } from "./numbersound-page";

const X = E.numbersound;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_ladder });
const worth = (value: number) => screen.getByRole("button", { name: fill(P.switch, { worth: String(value) }) });
const press = (button: HTMLElement) => act(() => fireEvent.click(button));
/** Whether the page's own line says all of these: the kit's tiles have status regions of their own. */
const says = (...lines: string[]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(lines.join(" ")));
const output = (number: string, binary: string, volts: string) => fill(P.status.output, { number, binary, volts });
const even = (step: string) => fill(P.status.even, { step });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the steps that turn into music", () => {
  it("draws the ladder, the tone and the trick, every equation explained, and starts with 200", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_tone })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_worth })).toBeInTheDocument();
    // Three in the background, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    says(output("200", "11001000", "3.906"), even("19.5"));
  });

  it("turns one switch, and the number and the voltage follow", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    expect(worth(128)).toHaveAttribute("aria-pressed", "true");
    press(worth(128));
    expect(worth(128)).toHaveAttribute("aria-pressed", "false");
    says(output("72", "01001000", "1.406"), even("19.5"));
    setSlider(P.number, 255);
    says(output("255", "11111111", "4.980"), even("19.5"));
  });

  it("says what a wrong top resistor does to the step from 127 to 128", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    setSlider(P.off, 0.5);
    expect(
      screen
        .getAllByRole("status")
        .map((region) => plain(region.textContent))
        .join(),
    ).toContain(plain(fill(P.status.rises, { below: "127", half: "128", jump: "7.1", step: "19.5" })));
    setSlider(P.off, 1);
    expect(
      screen
        .getAllByRole("status")
        .map((region) => plain(region.textContent))
        .join(),
    ).toContain(plain(fill(P.status.falls, { below: "127", half: "128", jump: "5.2", step: "19.5" })));
  });

  it("keeps the number's share with fewer digits, down to a single switch", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    setSlider(P.bits, 4);
    says(output("12", "1100", "3.750"), even("312.5"));
    setSlider(P.bits, 1);
    says(output("1", "1", "2.500"), even("2,500.0"));
    expect(screen.getByRole("group", { name: P.switches }).querySelectorAll("button")).toHaveLength(1);
  });

  it("sets up the source's ladder of five digits", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[0]);
    says(output("31", "11111", "3.197"), even("103.1"));
    expect(sliderText(P.reference)).toMatch(/^3\.3\b/);
  });

  it("lets the tone's numbers run, and a switch turned by hand ends the run", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    renderWithProviders(<NumbersoundPage />);
    await scene();
    press(screen.getByRole("button", { name: /^(start|run)$/i }));
    let now = 0;
    // A little over 0.4 s of frames: the tone's second number, 159.
    for (let i = 0; i < 30; i += 1) {
      now += 16;
      act(() => frames.splice(0).forEach((frame) => frame(now)));
    }
    says(output("159", "10011111", "3.105"), even("19.5"));
    press(worth(1));
    says(output("158", "10011110", "3.086"), even("19.5"));
  });

  it("keeps the sound off until it is switched on, and its buttons with it", async () => {
    renderWithProviders(<NumbersoundPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    for (const name of Object.values<string>(P.sounds)) expect(screen.getByRole("button", { name })).toBeDisabled();
  });

  it("previews the ladder, no controls", async () => {
    renderWithProviders(<NumbersoundPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
