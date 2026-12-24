/**
 * The page on why a cloud becomes a disc against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the cloud, the chart and the trick's drawings, every equation explained; the first cloud
 * at its end, flat; half and half, and bumps that lose nothing, which make no disc; the whole angular momentum that
 * stays; a new cloud; the check cases' "Set it up"; the run once asked; and the preview.
 *
 * "To the end" works the whole run out at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DiscPage, DiscPreview } from "./disc-page";

const P = E.disc;
const S = P.play.status;
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const said = (line: string, values?: Record<string, string>) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });
const START = { all: "800", share: "80" };
const FIRST = { rounds: "10.0", left: "125", same: "100", angle: "5" };

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the cloud that becomes a disc", () => {
  it("draws the cloud, the chart and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<DiscPage />);
    await scene();
    for (const view of [P.view_chart, P.view_meeting, P.view_planets]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    await said(S.start, START);
    expect(screen.getByText(P.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.sun)).toBeInTheDocument();
  });

  it("ends as a flat disc of 125 clumps that all go round one way", { timeout: 180_000 }, async () => {
    renderWithProviders(<DiscPage />);
    await scene();
    press(P.play.to_end);
    await said(S.disc, FIRST);
    expect(screen.getByRole("button", { name: P.play.to_end })).toBeDisabled();
  });

  it("makes no disc of half and half, nor of bumps that lose nothing", { timeout: 180_000 }, async () => {
    renderWithProviders(<DiscPage />);
    await scene();
    setSlider(P.play.share, "50");
    await said(S.start, { ...START, share: "50" });
    expect(screen.getAllByText(P.play.no_spin)).toHaveLength(3);
    press(P.play.to_end);
    await said(S.none, { rounds: "10.0", left: "28", same: "64", angle: "35" });
    setSlider(P.play.share, "80");
    setSlider(P.play.bounce, "100");
    await said(S.start, START);
    expect(screen.queryByText(P.play.no_spin)).not.toBeInTheDocument();
    press(P.play.to_end);
    await said(S.none, { rounds: "10.0", left: "67", same: "85", angle: "32" });
  });

  it("draws a new cloud, held as the sliders have it", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<DiscPage />);
    const before = (await scene()).innerHTML;
    press(P.play.dice);
    await waitFor(() => expect(screen.getByRole("img", { name: P.view_scene }).innerHTML).not.toBe(before));
    await said(S.start, START);
  });

  it("sets up the check case after one round", { timeout: 180_000 }, async () => {
    renderWithProviders(<DiscPage />);
    await scene();
    setSlider(P.play.share, "60");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // The round cloud and the angular momentum that stays; the other four have nothing to set.
    expect(buttons).toHaveLength(2);
    act(() => fireEvent.click(buttons[1]));
    await said(S.going, { rounds: "1.0", left: "241", same: "97", angle: "16" });
    expect(sliderText(P.play.share)).toMatch(/^80\b/);
    act(() => fireEvent.click(buttons[0]));
    await said(S.start, START);
  });

  it("runs once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<DiscPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(screen.queryByText(fill(S.start, START))).toBeNull(), { timeout: 60_000 });
  });

  it("previews the cloud, no controls", async () => {
    renderWithProviders(<DiscPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
