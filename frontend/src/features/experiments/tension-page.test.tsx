/**
 * The ring the water holds' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the cut through the wire, the
 * chart and the trick, every equation explained; the wire just under the
 * surface, pushed up by 0.06 mN; «To the maximum» at 9.28 mN, 6.0 % over the
 * thin-ring rule, 3.86 mm up; the ring drawn up until the film tears at
 * 5.09 mm; soapy water; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TensionPage, TensionPreview } from "./tension-page";

const T = E.tension;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.split(`{{${key}}}`).join(value), line);
/** The line under the sliders: where the ring is and what the film pulls. */
const status = () => screen.getAllByRole("status").find((element) => /mN/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: T.view_scene });
const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the ring the water holds", () => {
  it("draws the cut, the chart and the trick, every equation explained, the wire just under the surface", async () => {
    renderWithProviders(<TensionPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Seven in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(T.play.status.start, { lift: "0.06" }));
    expect(screen.getByText(T.model.weight_numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("«To the maximum» shows 9.28 mN, 6.0 % over two straight edges, 3.86 mm up", async () => {
    renderWithProviders(<TensionPage />);
    await scene();
    press(T.play.to_greatest);
    await waitFor(() => expect(status()).toBe(fill(T.play.status.greatest, { pull: "9.28", more: "6.0", h: "3.86" })));
  });

  it("drawn up, the film pulls harder, then tears at 5.09 mm, still pulling 4.85 mN", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<TensionPage />);
    await scene();
    press("Start");
    await frames(2000);
    expect(status()).toMatch(/^The ring is [\d.]+ mm above the water/);
    await frames(5000);
    await waitFor(() => expect(status()).toBe(fill(T.play.status.torn, { h: "5.09", pull: "4.85", weight: "1.27" })));
  }, 30000);

  it("set by hand to 2 mm the film pulls with 6.46 mN, the weight of 0.66 g", async () => {
    renderWithProviders(<TensionPage />);
    await scene();
    setSlider(T.play.height, "2");
    await waitFor(() => expect(status()).toBe(fill(T.play.status.rising, { h: "2.00", pull: "6.46", g: "0.66" })));
  });

  it("in soapy water the film holds less: 4.07 mN at most, 2.55 mm up", async () => {
    renderWithProviders(<TensionPage />);
    await scene();
    act(() => fireEvent.change(screen.getByLabelText(T.play.liquid), { target: { value: "soap" } }));
    press(T.play.to_greatest);
    await waitFor(() => expect(status()).toBe(fill(T.play.status.greatest, { pull: "4.07", more: "12.7", h: "2.55" })));
  });

  it("sets up the soap case at its greatest pull and the buoyancy case at the start", async () => {
    renderWithProviders(<TensionPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(fill(T.play.status.greatest, { pull: "4.07", more: "12.7", h: "2.55" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(fill(T.play.status.start, { lift: "0.06" })));
  });

  it("previews the ring drawn out, no controls", async () => {
    renderWithProviders(<TensionPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
