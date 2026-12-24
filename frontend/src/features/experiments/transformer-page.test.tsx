/**
 * The transformer's page against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; the
 * battery's flash and what stays after it; the check cases' "Set it up"; and the
 * preview.
 *
 * The battery runs on faked animation frames: the flash lasts some 10 s, and a frame that takes
 * jsdom longer than the kit's 50 ms step would stretch it to minutes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TransformerPage, TransformerPreview } from "./transformer-page";
import { useTried } from "./tried";

const P = E.transformer;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const says = (line: string) => waitFor(() => expect(screen.getByText(line)).toBeInTheDocument());
const frames = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms);
  });
const lit = (n1: string, n2: string, lamp: string, share: string) => fill(P.play.status.mains, { n1, n2, lamp, share });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("two coils and no wire between", () => {
  it("draws the ring, the turns and the trick, every equation explained, the lamp alight", async () => {
    renderWithProviders(<TransformerPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(lit("600", "1,200", "11.4", "95"));
  });

  it("gives a flash from the battery, and then only a warm coil", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<TransformerPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.battery_long })));
    await says(fill(P.play.status.flash, { flash: "11.4" }));
    expect(screen.getByText(P.play.end_a)).toBeInTheDocument();
    expect(screen.queryByText(P.play.promised_v)).not.toBeInTheDocument();
    await frames(11_000);
    await says(fill(P.play.status.still, { current: "0.83", heat: "5" }));
  });

  it("sets up the check cases, the gap and the battery among them", async () => {
    renderWithProviders(<TransformerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.play.n2)).toMatch(/^20\b/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(P.play.gap)).toMatch(/^1\.0\b/));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(P.play.status.flash, { flash: "11.4" }));
  });

  it("previews the ring, no controls", async () => {
    renderWithProviders(<TransformerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
