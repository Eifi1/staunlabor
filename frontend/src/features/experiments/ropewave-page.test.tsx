/**
 * The page of the wave at the rope's end against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what a wall, a ring and a heavier, lighter and equal rope send back; the middle of
 * the turn; the time's slider and a new flick; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RopewavePage, RopewavePreview } from "./ropewave-page";

const X = E.ropewave;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the wave at the rope's end", () => {
  it("draws the rope, the chart and the mirror, every equation explained, the hump on its way", async () => {
    renderWithProviders(<RopewavePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_mirror })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.before, { v: "10.0" }));
    // Without a second rope its slider rests.
    expect(screen.getByRole("slider", { name: X.play.second_g_m })).toBeDisabled();
  });

  it("sends back a dip from the wall, a hump from the ring, a third as a dip from the heavier rope", async () => {
    renderWithProviders(<RopewavePage />);
    await scene();
    pick(X.play.ends.ring);
    expect(status()).toContain(S.after_ring);
    pick(X.play.ends.rope);
    expect(status()).toContain(fill(S.after_heavier, { back: "33", on: "67" }));
    pick(X.play.ends.wall);
    expect(status()).toContain(S.after_wall);
  });

  it("sends nothing back from an equal rope, and a hump from a lighter one", async () => {
    renderWithProviders(<RopewavePage />);
    await scene();
    pick(X.play.ends.rope);
    const field = screen.getByRole("textbox", { name: `${X.play.second_g_m} (g/m)` });
    const type = (value: string) =>
      act(() => {
        fireEvent.change(field, { target: { value } });
        fireEvent.blur(field);
      });
    type("100");
    expect(status()).toContain(S.after_same);
    press(X.play.to_turn);
    expect(status()).toContain(S.turn_same);
    type("25");
    expect(status()).toContain(fill(S.after_lighter, { back: "33", on: "133" }));
  });

  it("stands in the middle of the turn: straight at the wall, the ring at 20 cm", async () => {
    renderWithProviders(<RopewavePage />);
    await scene();
    press(X.play.to_turn);
    expect(status()).toContain(S.turn_wall);
    pick(X.play.ends.ring);
    press(X.play.to_turn);
    expect(status()).toContain(fill(S.turn_ring, { cm: "20" }));
  });

  it("shows the mirror's wave when asked, at a wall and not at a second rope", async () => {
    renderWithProviders(<RopewavePage />);
    const view = await scene();
    const lines = () => view.querySelectorAll("polyline").length;
    expect(lines()).toBe(1);
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.mirror })));
    expect(lines()).toBe(3);
    pick(X.play.ends.rope);
    // The two ropes, and no mirror.
    expect(lines()).toBe(2);
  });

  it("follows the time's slider, and flicks anew once the wave is back", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<RopewavePage />);
      await scene();
      setSlider(X.play.time, 1.2);
      expect(status()).toContain(S.after_wall);
      press("Start");
      expect(status()).toContain(S.hand);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<RopewavePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.tension_n)).toMatch(/^20/);
    expect(status()).toContain(fill(S.before, { v: "14.1" }));
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.tension_n)).toMatch(/^10/);
    expect(status()).toContain(fill(S.after_heavier, { back: "33", on: "67" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.turn_ring, { cm: "20" }));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(S.turn_wall);
  });

  it("previews the hump on its way, no controls", async () => {
    renderWithProviders(<RopewavePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
