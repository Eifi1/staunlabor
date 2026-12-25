/**
 * The mayonnaise page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the five bowls of the buttons and what becomes of each; the whisk run anew; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MayonnaisePage, MayonnaisePreview } from "./mayonnaise-page";

const X = E.mayonnaise;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the oil that stands", () => {
  it("draws the drops, the glass and the charts, and explains every equation", async () => {
    renderWithProviders(<MayonnaisePage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.stands, { oil: "80.2", um: "5.0", pa: "968" }));
    expect(drawing).toHaveTextContent(X.scene.stands);
    expect(drawing).toHaveTextContent(fill(X.scene.drops, { um: "5.0" }));
  });

  it("merges the drops with too little yolk, splits without, breaks with too much oil and runs with much water", async () => {
    renderWithProviders(<MayonnaisePage />);
    const drawing = await scene();
    press(X.play.choice.pinch);
    expect(status()).toContain(fill(S.stands_merged, { oil: "80.2", whisk: "5.0", um: "11", pa: "426" }));
    press(X.play.choice.bare);
    expect(status()).toContain(S.splits);
    expect(drawing).toHaveTextContent(X.scene.no_drops);
    press(X.play.choice.much);
    expect(status()).toContain(fill(S.breaks, { oil: "91.5" }));
    expect(drawing).toHaveTextContent(X.scene.breaks);
    press(X.play.choice.thin);
    expect(status()).toContain(fill(S.runs, { oil: "39.4", um: "5.0" }));
    press(X.play.choice.mayonnaise);
    expect(status()).toContain(fill(S.stands, { oil: "80.2", um: "5.0", pa: "968" }));
  });

  it("never prints a share just past a limit as the limit itself", async () => {
    renderWithProviders(<MayonnaisePage />);
    await scene();
    const pour = (oil: string) => {
      const box = screen.getByRole("textbox", { name: `${X.play.oil_ml} (mL)` });
      act(() => fireEvent.change(box, { target: { value: oil } }));
      act(() => fireEvent.blur(box));
    };
    pour("195");
    expect(status()).toContain(fill(S.breaks, { oil: "84.1" }));
    pour("66");
    expect(status()).toContain(fill(S.stands, { oil: "64.1", um: "5.0", pa: "4" }));
  });

  it("whisks anew from coarse drops", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<MayonnaisePage />);
      const drawing = await scene();
      press("Start");
      expect(drawing).toHaveTextContent(fill(X.scene.drops, { um: "45" }));
      expect(drawing).not.toHaveTextContent(X.scene.stands);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<MayonnaisePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.yolk_g)).toMatch(/^1\.0/);
    expect(sliderText(X.play.water_ml)).toMatch(/^36/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.oil_ml)).toMatch(/^194/);
    expect(status()).toContain(fill(S.stands, { oil: "83.98", um: "5.0", pa: "1,249" }));
  });

  it("previews the drops, no controls", async () => {
    renderWithProviders(<MayonnaisePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
