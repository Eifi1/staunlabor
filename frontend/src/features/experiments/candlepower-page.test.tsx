/**
 * The page of the person on a light bulb's power against the engine's defaults (`src/test/experiments.ts`): the day and the hall, every
 * equation explained; the two buttons; another person; the day running to midnight and an hour set by hand that stops it; nothing but the
 * desk; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CandlepowerPage, CandlepowerPreview } from "./candlepower-page";

const X = E.candlepower;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const day = () => screen.findByRole("img", { name: X.view_day });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (time: string, what: keyof typeof X.activities, watts: string, bulbs: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent ?? ""))).toContain(
    plain(fill(P.status, { time, what: X.activities[what], watts, bulbs })),
  );
/** How brightly the bulbs glow, summed: as many as the person needs. */
const glow = () =>
  screen.getAllByTestId("bulb").reduce((sum, bulb) => sum + Number(bulb.getAttribute("fill-opacity")), 0);

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (seconds: number) => {
    for (let i = 0; i < Math.round(20 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a person on a light bulb's power", () => {
  it("sits still on almost one bulb, two hundred in a hall, every equation explained", async () => {
    renderWithProviders(<CandlepowerPage />);
    await day();
    expect(screen.getByRole("img", { name: X.view_hall })).toBeInTheDocument();
    // Two in the model, two in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says("22:00", "still", "97", "1.0");
    expect(screen.getAllByTestId("bulb")).toHaveLength(8);
    expect(glow()).toBeCloseTo(0.974, 3);
    expect(screen.getByTestId("person")).toHaveAttribute("data-doing", "still");
    expect(screen.getAllByTestId("guest")).toHaveLength(200);
    expect(screen.getAllByTestId("heater")).toHaveLength(10);
  });

  it("takes five bulbs to jog, and goes back to the chair", async () => {
    renderWithProviders(<CandlepowerPage />);
    await day();
    press(P.jog);
    says("13:00", "run", "515", "5.1");
    expect(glow()).toBeCloseTo(5.146, 3);
    press(P.sit);
    says("22:00", "still", "97", "1.0");
    // No jogging in the day: nothing to go to.
    setSlider(P.run_h, 0);
    expect(screen.getByRole("button", { name: P.jog })).toBeDisabled();
  });

  it("reckons with another equation for a woman, and another hall", async () => {
    renderWithProviders(<CandlepowerPage />);
    await day();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.sexes.female })));
    setSlider(P.mass, 60);
    says("22:00", "still", "77", "0.8");
    setSlider(P.people, 40);
    expect(screen.getAllByTestId("guest")).toHaveLength(40);
    expect(screen.getAllByTestId("heater")).toHaveLength(2);
  });

  it("runs to midnight and stops, begins again, and stands where the hour is set by hand", async () => {
    const run = frames();
    renderWithProviders(<CandlepowerPage />);
    await day();
    setSlider(P.hour, 23);
    says("23:00", "sleep", "81", "0.8");
    act(() => fireEvent.click(screen.getByRole("button", { name: /^(run|resume|start)$/i })));
    run(2);
    says("24:00", "sleep", "81", "0.8");
    act(() => fireEvent.click(screen.getByRole("button", { name: /^(run|resume|start)$/i })));
    run(1);
    expect(parseFloat(sliderText(P.hour) ?? "")).toBeLessThan(2);
    setSlider(P.hour, 12);
    run(1);
    says("12:00", "walk", "260", "2.6");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CandlepowerPage />);
    await day();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    // Women of 55 kg: 62.6 W at rest, 1.2 times that in the chair.
    says("22:00", "still", "75", "0.8");
    act(() => fireEvent.click(buttons[3]));
    says("22:00", "still", "97", "1.0");
  });

  it("holds still once the reader is in the field of the time, so that nothing writes over what he types", async () => {
    renderWithProviders(<CandlepowerPage />);
    await day();
    act(() => fireEvent.click(screen.getByRole("button", { name: /^(run|resume|start)$/i })));
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.hour} (h)` })));
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("previews the day, no controls", async () => {
    renderWithProviders(<CandlepowerPreview paused />);
    expect(await day()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
