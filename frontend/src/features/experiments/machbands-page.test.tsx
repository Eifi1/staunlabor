/**
 * The page "Stripes nobody drew" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the picture, its curve and every equation explained; the meter; the
 * sheet; the hard edge, where the two calculations part; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MachbandsPage, MachbandsPreview } from "./machbands-page";

const M = E.machbands;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const view = () => screen.findByRole("img", { name: M.view });
const reads = (v: string) => screen.queryByText(fill(M.play.reads, { v }));

beforeEach(() => {
  mockExperiments();
});

describe("the stripes nobody drew", () => {
  it("shows the picture and what the meter reads, every equation explained", async () => {
    renderWithProviders(<MachbandsPage />);
    await view();
    expect(status()).toBe(S.ramp);
    expect(screen.getByText(fill(M.play.level, { n: "218" }))).toBeInTheDocument();
    // One subtraction reads the ramp's end brighter than the 70 % that are there.
    expect(reads("71.5")).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("reads the same light everywhere beside the ramp", async () => {
    renderWithProviders(<MachbandsPage />);
    await view();
    for (const [place, level] of [
      [90, "218"],
      [70, "218"],
      [40, "89"],
      [10, "89"],
    ] as const) {
      setSlider(M.play.meter, place);
      await waitFor(() => expect(screen.getByText(fill(M.play.level, { n: level }))).toBeInTheDocument());
    }
  });

  it("covers the ramp and uncovers it again", async () => {
    renderWithProviders(<MachbandsPage />);
    await view();
    press(M.play.cover);
    expect(screen.getByRole("img", { name: M.view_covered })).toBeInTheDocument();
    expect(status()).toBe(S.covered);
    press(M.play.uncover);
    expect(await view()).toBeInTheDocument();
    expect(status()).toBe(S.ramp);
  });

  it("makes the ramp a hard edge, where only the subtraction expects lines, and none with nothing taken off", async () => {
    renderWithProviders(<MachbandsPage />);
    await view();
    press(M.play.harden);
    expect(sliderText(M.play.ramp)).toMatch(/^0\b/);
    expect(status()).toBe(`${S.edge} ${S.edge_subtraction}`);
    setSlider(M.play.share, 0);
    await waitFor(() => expect(status()).toBe(`${S.edge} ${S.edge_nothing}`));
    press(M.play.soften);
    expect(status()).toBe(S.ramp);
    setSlider(M.play.ramp, 3);
    await waitFor(() => expect(status()).toBe(S.narrow));
  });

  it("draws one calculation's curve beside the light's, and says which", async () => {
    renderWithProviders(<MachbandsPage />);
    const drawing = await view();
    const lines = () => drawing.querySelectorAll("path[fill=none]");
    expect(lines()).toHaveLength(1);
    pick(M.play.curve_subtraction);
    expect(lines()).toHaveLength(2);
    expect(screen.getByText(M.play.caption_subtraction)).toBeInTheDocument();
    pick(M.play.curve_evened);
    expect(lines()).toHaveLength(2);
    expect(screen.getByText(M.play.caption_evened)).toBeInTheDocument();
  });

  it("sets up the hard edge of a check case, uncovered", async () => {
    renderWithProviders(<MachbandsPage />);
    await view();
    press(M.play.cover);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    expect(await view()).toBeInTheDocument();
    expect(sliderText(M.play.share)).toMatch(/^50/);
    expect(status()).toBe(`${S.edge} ${S.edge_subtraction}`);
  });

  it("previews the picture and its curve, no controls", async () => {
    renderWithProviders(<MachbandsPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
