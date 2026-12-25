/**
 * The water pipe's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the full surge and the smaller one of a slow tap; the soft pipe; the gap; the tap shut anew; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WaterhammerPage, WaterhammerPreview } from "./waterhammer-page";

const X = E.waterhammer;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** The closing time is on a logarithmic track, so it is typed. */
const shutIn = (ms: string) => {
  const box = screen.getByRole("textbox", { name: `${X.play.close_ms} (ms)` });
  act(() => fireEvent.change(box, { target: { value: ms } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the blow in the water pipe", () => {
  it("draws the pipe and the trick, every equation explained, 20 bar in 5 ms", async () => {
    renderWithProviders(<WaterhammerPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.full, { close: "5", round: "15.0", surge: "20.0" }));
    expect(status()).toContain(S.torn);
  });

  it("leaves 3 bar and no gap of a tap shut in a blink, whatever the wall", async () => {
    renderWithProviders(<WaterhammerPage />);
    await scene();
    shutIn("100");
    expect(status()).toContain(fill(S.part, { close: "100", round: "15.0", surge: "3.0" }));
    expect(status()).not.toContain(S.torn);
    pick(X.play.materials.pe);
    expect(status()).toContain(fill(S.part, { close: "100", round: "84.3", surge: "3.0" }));
  });

  it("softens the fast blow in a soft pipe, and doubles it with the water's speed", async () => {
    renderWithProviders(<WaterhammerPage />);
    await scene();
    pick(X.play.materials.pe);
    expect(status()).toContain(fill(S.full, { close: "5", round: "84.3", surge: "3.6" }));
    pick(X.play.materials.copper);
    setSlider(X.play.speed_m_s, 3);
    expect(status()).toContain(fill(S.full, { close: "5", round: "15.0", surge: "39.9" }));
  });

  it("shuts the tap anew from the time naught", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<WaterhammerPage />);
      await scene();
      expect(screen.getByText("185 ms")).toBeInTheDocument();
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      expect(screen.getByText("0 ms")).toBeInTheDocument();
      expect(screen.getByText(fill(X.scene.tap, { bar: "3.0" }))).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<WaterhammerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(fill(S.full, { close: "5", round: "76.1", surge: "26.2" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.length_m)).toMatch(/^37\.2/);
    expect(status()).toContain(S.torn);
  });

  it("previews the wave on its way, no controls", async () => {
    renderWithProviders(<WaterhammerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
