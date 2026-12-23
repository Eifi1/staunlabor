/**
 * The soap's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): water alone, single molecules up to the limit and
 * balls beyond, every equation explained; a longer tail, a lower limit; the grease's
 * note where it was not measured; the check cases' "Set it up"; the preview.
 *
 * The soap running in is not waited for: the slider and the button set it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoapPage, SoapPreview } from "./soap-page";

const T = E.soap;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(
      screen.getAllByRole("status").some((one) => one.textContent === fill(line, values)),
      fill(line, values),
    ).toBe(true),
  );
const scene = () => screen.findByRole("img", { name: T.view_scene });
const balls = () => screen.queryAllByTestId("ball");
const molecules = () => screen.queryAllByTestId("molecule");

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("how soap carries grease into water", () => {
  it("starts with water alone and explains every equation", async () => {
    renderWithProviders(<SoapPage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_split })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_tail })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(S.water);
    expect(molecules()).toHaveLength(0);
    expect(balls()).toHaveLength(0);
    for (const line of [T.model.balance_numbers, T.model.size_numbers, T.model.grease_numbers, T.model.washing]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(screen.getByText(T.sweet.power)).toBeInTheDocument();
  });

  it("has single molecules up to the limit, balls beyond, and the single ones no more", async () => {
    renderWithProviders(<SoapPage />);
    await scene();
    setSlider(T.play.total, "5");
    await says(S.below, { total: "5.0", limit: "8.2" });
    // 23 in the water, 7 on the grease.
    expect(molecules()).toHaveLength(30);
    act(() => fireEvent.click(screen.getByRole("button", { name: T.play.to_limit })));
    await says(S.limit, { limit: "8.2", share: "0.9" });
    expect(balls()).toHaveLength(0);
    setSlider(T.play.total, "12");
    await says(`${S.forming} ${S.unseen}`, { share: "28", singles: "8.7" });
    setSlider(T.play.total, "50");
    await says(S.balls, { singles: "9.1", inside: "40.9" });
    expect(balls()).toHaveLength(3);
    const single = molecules().length;
    setSlider(T.play.total, "110");
    await waitFor(() => expect(balls()).toHaveLength(8));
    expect(molecules().length - single).toBeLessThanOrEqual(1);
  });

  it("has room for the most there can be, with the shortest tail and the longest", async () => {
    renderWithProviders(<SoapPage />);
    await scene();
    setSlider(T.play.total, "110");
    setSlider(T.play.tail, "10");
    // 170 single in the water and 11 on the grease, eight balls among them.
    await waitFor(() => expect(balls()).toHaveLength(8));
    expect(molecules()).toHaveLength(181);
    expect(screen.getByText(T.play.grease_note_other)).toBeInTheDocument();
    setSlider(T.play.tail, "14");
    await waitFor(() => expect(balls()).toHaveLength(7));
    setSlider(T.play.total, "5");
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((s) => s.textContent?.includes("in balls"))).toBe(true),
    );
  });

  it("sets up the check cases: eleven carbons, three per cent of SDS", async () => {
    renderWithProviders(<SoapPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.limit, { limit: "16.3", share: "0.5" });
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(balls()).toHaveLength(8));
    expect(screen.getByText(T.play.grease_note)).toBeInTheDocument();
  });

  it("previews the water, no controls", async () => {
    renderWithProviders(<SoapPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
