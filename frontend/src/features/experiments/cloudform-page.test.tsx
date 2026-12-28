/**
 * The page of the clouds that are flat below against the engine's defaults (`src/test/experiments.ts`): the clouds on one base, every equation
 * explained; the two buttons' air; a damper lake; fog; the climb from the ground to its end, paused and held; a check case's "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CloudformPage, CloudformPreview } from "./cloudform-page";

const X = E.cloudform;
const P = X.play;
/** Hard spaces as plain ones, and no separators in the thousands. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ").replace(/(\d)[,’'](?=\d{3})/g, "$1");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const sky = () => screen.findByRole("img", { name: X.view_sky });
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const RUN = /^(run|resume|start)$/i;
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (which: keyof typeof P.status, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent ?? ""))).toContain(
    plain(fill(P.status[which], values)),
  );
const baseY = (which: "land" | "lake") =>
  Number(/,([\d.]+)/.exec(screen.getByTestId(`base-${which}`).getAttribute("d") ?? "")?.[1]);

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

describe("clouds that are flat below", () => {
  it("shows five clouds on one base, every equation explained", async () => {
    renderWithProviders(<CloudformPage />);
    await sky();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    says("cloud", { height: "2700", temp: "5.7", base: "1255" });
    expect(screen.getAllByTestId("cloud")).toHaveLength(5);
    expect(baseY("land")).toBe(baseY("lake"));
    expect(screen.queryByTestId("lake-lines")).not.toBeInTheDocument();
  });

  it("hangs the clouds low in muggy air and high in dry air", async () => {
    renderWithProviders(<CloudformPage />);
    await sky();
    press(P.humid);
    says("cloud", { height: "2700", temp: "14.8", base: "761" });
    press(P.dry);
    says("clear", { height: "2700", temp: "8.6", dew: "0.6" });
    expect(screen.getAllByTestId("bubble")).toHaveLength(5);
  });

  it("lets a damper lake have its clouds lower than the fields", async () => {
    renderWithProviders(<CloudformPage />);
    await sky();
    setSlider(P.lake, 2);
    expect(baseY("lake")).toBeGreaterThan(baseY("land"));
    expect(screen.getByTestId("lake-lines")).toBeInTheDocument();
    // Between the two bases: clouds over the lake, clear bubbles over the fields.
    setSlider(P.height, 1100);
    expect(screen.getAllByTestId("cloud")).toHaveLength(2);
    expect(screen.getAllByTestId("bubble")).toHaveLength(3);
  });

  it("keeps the dew point at the temperature, and calls that fog", async () => {
    renderWithProviders(<CloudformPage />);
    await sky();
    setSlider(P.temp, 10);
    expect(parseFloat(sliderText(P.dew) ?? "")).toBe(10);
    says("fog");
  });

  it("climbs from the ground, stands while paused, goes on and ends in grown clouds", async () => {
    const run = frames();
    renderWithProviders(<CloudformPage />);
    await sky();
    const height = () => parseFloat(plain(sliderText(P.height) ?? ""));
    press(RUN);
    run(1);
    expect(height()).toBeGreaterThan(300);
    expect(height()).toBeLessThan(700);
    expect(screen.getAllByTestId("bubble")).toHaveLength(5);
    press(/pause/i);
    const stood = height();
    run(1);
    expect(height()).toBe(stood);
    press(RUN);
    run(6);
    says("cloud", { height: "2755", temp: "5.4", base: "1255" });
    expect(screen.getByRole("button", { name: RUN })).toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CloudformPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(parseFloat(sliderText(P.temp) ?? "")).toBe(20);
    expect(parseFloat(sliderText(P.dew) ?? "")).toBe(10);
    act(() => fireEvent.click(buttons[5]));
    expect(parseFloat(sliderText(P.lake) ?? "")).toBe(2);
  });

  it("previews the climb, no controls", async () => {
    renderWithProviders(<CloudformPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
