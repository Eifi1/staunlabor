/**
 * The half moon's page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained; the
 * nights' buttons and the status in its four cases; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HalfmoonPage, HalfmoonPreview } from "./halfmoon-page";
import { useTried } from "./tried";

const W = E.halfmoon;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const status = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const HALF = fill(W.play.status.before, { days: "7.4", lit: "50 %", moon: "8.2 %" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the half moon that is not half as bright", () => {
  it("opens at the half moon, half lit and with a twelfth of the light, every equation explained", async () => {
    renderWithProviders(<HalfmoonPage />);
    const view = await scene();
    await says(HALF);
    const words = plain(view.textContent ?? "");
    for (const figure of ["50 %", "32 %", "8.2 %", fill(W.play.moons_line, { moons: "12.2" })])
      expect(words).toContain(figure);
    const heap = screen.getByRole("img", { name: W.view_grains });
    expect(plain(heap.textContent ?? "")).toContain(fill(W.play.shade_line, { share: "49 %" }));
    expect(screen.getByRole("img", { name: W.view_chart })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("goes to full moon, to the night of half the light and back", async () => {
    renderWithProviders(<HalfmoonPage />);
    await scene();
    press(W.play.night_full);
    await says(fill(W.play.status.full, { extra: "35 %" }));
    press(W.play.night_half_light);
    await says(fill(W.play.status.before, { days: "2.2", lit: "94 %", moon: "50 %" }));
    press(W.play.night_half);
    await says(HALF);
  });

  it("tells the days after full moon, and the surge while it is there", async () => {
    renderWithProviders(<HalfmoonPage />);
    await scene();
    setSlider(W.play.day, 1);
    await says(fill(W.play.status.after, { days: "1.0", lit: "99 %", moon: "71 %" }));
    setSlider(W.play.day, 0.2);
    const night = fill(W.play.status.after, { days: "0.2", lit: "100 %", moon: "93 %" });
    await says(`${night} ${fill(W.play.status.surge, { extra: "23 %" })}`);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HalfmoonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(W.play.day)).toMatch(/^0\.00/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(W.play.day)).toMatch(/2\.24/));
  });

  it("previews the moon at its half, no controls", async () => {
    renderWithProviders(<HalfmoonPreview paused />);
    expect(plain((await scene()).textContent ?? "")).toContain("8.2 %");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
