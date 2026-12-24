/**
 * The clock's escapement's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the movement, the chart and the
 * trick's two drawings, every equation explained, the page's 12 lb at Q 10,000;
 * the pendulum let go by hand at 5° settling towards 3.05° at ten minutes a second; the weight
 * unhooked, the swing dying; the anchor, which ignores the push's place and
 * stops at Q 2000; the check cases' "Set it up"; and the preview.
 *
 * The clock runs on faked animation frames, so a swing is read without waiting
 * for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EscapementPage, EscapementPreview } from "./escapement-page";

const X = E.escapement;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders. */
const status = () =>
  screen.getAllByRole("status").find((element) => /°|h\.|1\/e/.test(element.textContent ?? ""))?.textContent;
const scene = () => screen.findByRole("img", { name: X.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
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

describe("the clock's escapement", () => {
  it("draws the movement, the chart and the trick's two drawings, every equation explained", async () => {
    renderWithProviders(<EscapementPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_phase })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_places })).toBeInTheDocument();
    // Seven in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(sliderText(X.play.weight)).toMatch(/^5\.44\b/);
    expect(sliderText(X.play.place)).toMatch(/^0\.0\b/);
    expect(screen.getByText(X.model.balance_numbers)).toBeInTheDocument();
    expect(screen.getByText(X.model.airy_numbers)).toBeInTheDocument();
    expect(screen.getByText(X.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText("3.05")).toBeInTheDocument();
    expect(screen.getAllByText("−15.26").length).toBeGreaterThan(0);
  });

  it("lets the pendulum go by hand at 5° and settles it towards 3.05°", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<EscapementPage />);
    await scene();
    // Ten minutes a second: half an hour of the clock in three seconds.
    pick(X.play.speeds["600"]);
    await frames(3000);
    const escaped = S.settling.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const settling = new RegExp(
      `^${escaped.replace("\\{\\{now\\}\\}", "([\\d.]+)").replace("\\{\\{steady\\}\\}", "3\\.05")}$`,
    );
    await waitFor(() => expect(status()).toMatch(settling));
    await waitFor(() => expect(Number(settling.exec(status() ?? "")?.[1])).toBeLessThan(4.8));
    expect(Number(settling.exec(status() ?? "")?.[1])).toBeGreaterThan(3.1);
  }, 30000);

  it("unhooked, the swing dies: to 1/e in 1.77 h", async () => {
    renderWithProviders(<EscapementPage />);
    await scene();
    pick(X.play.unhooked);
    await waitFor(() => expect(status()).toBe(fill(S.free, { h: "1.77" })));
  });

  it("the anchor ignores the push's place and gains 6.32 s a day by its push", async () => {
    renderWithProviders(<EscapementPage />);
    await scene();
    pick(X.play.kind_anchor);
    await waitFor(() => expect(screen.getByRole("slider", { name: X.play.place })).toBeDisabled());
    expect(screen.getByText("6.32")).toBeInTheDocument();
    expect(screen.getByText("−8.94")).toBeInTheDocument();
  });

  it("sets up the decay's, the push before the middle's and Hoyng's anchor's cases", async () => {
    renderWithProviders(<EscapementPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(S.free, { h: "0.18" })));
    expect(screen.getByRole("radio", { name: X.play.unhooked })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.place)).toMatch(/^−1\.0\b|^-1\.0\b/));
    expect(screen.getByText("20.31")).toBeInTheDocument();
    // The anchor at Q 2000 with 12 lb: too weak for its 1.72°.
    pick(X.play.kind_anchor);
    await waitFor(() => expect(status()).toBe(fill(S.stops_anchor, { deg: "1.36" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.weight)).toMatch(/^14\.72\b/));
    expect(screen.getByRole("radio", { name: X.play.kind_anchor })).toBeChecked();
    expect(screen.getByText("9.79")).toBeInTheDocument();
  });

  it("previews the movement, no controls", async () => {
    renderWithProviders(<EscapementPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
