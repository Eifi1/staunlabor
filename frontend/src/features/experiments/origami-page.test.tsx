/**
 * The folded map's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; the map
 * pulled open and stopped on the way; at right angles one way after the other; the packet; the check cases' "Set it up"; and the
 * preview.
 *
 * The clock runs on faked animation frames, so the pull is read without waiting for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OrigamiPage, OrigamiPreview } from "./origami-page";
import { useTried } from "./tried";

const X = E.origami;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text);
const scene = () => screen.findByRole("img", { name: X.view_sheet });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("folded, and open in one pull", () => {
  it("draws the sheet, the packet and the chart, every equation explained", async () => {
    renderWithProviders(<OrigamiPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [X.view_packet, X.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("panel")).toHaveLength(35);
    expect(screen.getAllByTestId("column")).toHaveLength(7);
    expect(screen.getAllByTestId("pull")).toHaveLength(2);
    says(fill(S.both, { width: "95", length: "32" }));
  });

  it("pulls the map open, and stops on the way when asked", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<OrigamiPage />);
    await scene();
    press(X.play.open);
    await frames(300);
    press(X.play.stop);
    expect(screen.queryByRole("button", { name: X.play.stop })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.close })).toBeEnabled();
    press(X.play.open);
    for (let k = 0; k < 10; k += 1) await frames(300);
    says(S.open);
    expect(screen.getByRole("button", { name: X.play.open })).toBeDisabled();
    expect(screen.queryByTestId("pull")).not.toBeInTheDocument();
  }, 60_000);

  it("opens one way after the other at right angles", async () => {
    renderWithProviders(<OrigamiPage />);
    await scene();
    pick(X.play.right);
    says(S.between);
    slide(X.play.pull, 25);
    says(fill(S.first, { width: "71" }));
    slide(X.play.pull, 75);
    says(fill(S.second, { length: "71" }));
    pick(X.play.slanted);
    says(fill(S.both, { width: "100", length: "77" }));
  });

  it("folds the map up into a packet, longer the more the creases slant", async () => {
    renderWithProviders(<OrigamiPage />);
    await scene();
    slide(X.play.pull, 0);
    says(fill(S.closed, { long: "104", high: "60" }));
    slide(X.play.slant, 90);
    says(fill(S.closed, { long: "59", high: "60" }));
    slide(X.play.columns, 15);
    slide(X.play.strips, 15);
    says(fill(S.closed, { long: "20", high: "28" }));
    expect(screen.getAllByTestId("panel")).toHaveLength(225);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<OrigamiPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(fill(S.both, { width: "82", length: "71" }));
    act(() => fireEvent.click(buttons[5]));
    says(fill(S.closed, { long: "104", high: "60" }));
  });

  it("previews the map half open, no controls", async () => {
    renderWithProviders(<OrigamiPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("panel")).toHaveLength(35);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
