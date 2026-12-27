/**
 * The charcoal's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the wall by the pores' width; the water that leaks from the start and that stays clean longer; the filter
 * run anew; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ActivecarbonPage, ActivecarbonPreview } from "./activecarbon-page";

const X = E.activecarbon;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const clean = (area: string, litres: string, time: string) =>
  fill(X.play.status.clean, { area, clean: litres, time: fill(X.play.days, { n: time }) });
/** Types a value into a slider's number field: two tracks are logarithmic. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

beforeEach(() => {
  mockExperiments();
});

describe("a football pitch in a spoon", () => {
  it("draws the filter and the measured carbons, every equation explained, 150 litres clean", async () => {
    renderWithProviders(<ActivecarbonPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(clean("7,044", "150", "12.5"));
    expect(screen.getByText(fill(X.scene.pitches, { n: "0.99" }))).toBeInTheDocument();
  });

  it("lets the blue through at once with pores ten times as wide", async () => {
    renderWithProviders(<ActivecarbonPage />);
    await scene();
    type(X.play.pore_nm, "nm", "10");
    expect(status()).toContain(fill(X.play.status.leak, { area: "704", leak: "12" }));
  });

  it("cleans more than twice the water with twice the charcoal", async () => {
    renderWithProviders(<ActivecarbonPage />);
    await scene();
    type(X.play.carbon_g, "g", "12");
    expect(status()).toContain(clean("14,088", "347", "28.9"));
  });

  it("starts with fresh charcoal", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<ActivecarbonPage />);
      await scene();
      expect(screen.getByText("99 L")).toBeInTheDocument();
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      expect(screen.getByText("0 L")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<ActivecarbonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.pore_nm)).toMatch(/^1\.26/);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.dye_mg_l)).toMatch(/^8\.0/);
    // The query reads the no-break space before the per cent sign as a plain one.
    expect(screen.getByText(fill(X.play.cover, { cover: "50" }).replace("\u00a0", " "))).toBeInTheDocument();
  });

  it("previews the filter at work, no controls", async () => {
    renderWithProviders(<ActivecarbonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
