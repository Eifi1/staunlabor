/**
 * The page "The same grey twice" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; two equal greys, the sheet
 * over their surroundings; a round, in which the left grey is kept back until the match is told, on
 * the grounds and in the stripes; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SamegreyPage, SamegreyPreview } from "./samegrey-page";

const S = E.samegrey;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => document.querySelector("p[role=status]")?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const grounds = () => screen.findByRole("img", { name: S.view_grounds });
const ramp = () => screen.getByRole("img", { name: S.view_ramp });

beforeEach(() => {
  mockExperiments();
});

describe("the same grey twice", () => {
  it("shows two equal greys and what the filter asks for, every equation explained", async () => {
    renderWithProviders(<SamegreyPage />);
    await grounds();
    expect(status()).toBe(fill(S.play.status.open_same, { left: "128" }));
    expect(within(ramp()).getByText(fill(S.ramp.filter, { n: "144" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.play.filter_lighter, { d: "6.4" }))).toBeInTheDocument();
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
  });

  it("covers everything but the patches, and sets unequal ones equal again", async () => {
    renderWithProviders(<SamegreyPage />);
    await grounds();
    press(S.play.cover);
    expect(screen.getByRole("img", { name: S.view_covered })).toBeInTheDocument();
    expect(status()).toBe(fill(S.play.status.covered_same, { left: "128" }));
    setSlider(S.play.right, 140);
    await waitFor(() =>
      expect(status()).toBe(fill(S.play.status.covered_lighter, { left: "128", right: "140", d: "4.7" })),
    );
    press(S.play.equal);
    expect(status()).toBe(fill(S.play.status.covered_same, { left: "128" }));
    press(S.play.uncover);
    expect(await grounds()).toBeInTheDocument();
  });

  it("keeps the left grey back during a round and tells it after the match", async () => {
    renderWithProviders(<SamegreyPage />);
    await grounds();
    expect(screen.getByRole("button", { name: S.play.match })).toBeDisabled();
    press(S.play.round);
    expect(status()).toBe(S.play.status.matching);
    expect(sliderText(S.play.right)).toMatch(/^170\b/);
    expect(within(ramp()).queryByText(fill(S.ramp.left, { n: "118" }))).not.toBeInTheDocument();
    expect(screen.getAllByText(S.play.later)).toHaveLength(3);
    expect(screen.getByRole("button", { name: S.play.cover })).toBeDisabled();
    setSlider(S.play.right, 130);
    await waitFor(() => expect(sliderText(S.play.right)).toMatch(/^130\b/));
    press(S.play.match);
    expect(status()).toContain(fill(S.play.status.judged_lighter, { left: "118", right: "130", d: "4.7" }));
    expect(status()).toContain("%");
    expect(within(ramp()).getByText(fill(S.ramp.left, { n: "118" }))).toBeInTheDocument();
    // The next round lays another grey.
    press(S.play.round);
    expect(sliderText(S.play.right)).toMatch(/^90\b/);
  });

  it("points the other way in the stripes, where no weight explains a lighter match", async () => {
    renderWithProviders(<SamegreyPage />);
    await grounds();
    pick(S.play.scene_stripes);
    expect(await screen.findByRole("img", { name: S.view_stripes })).toBeInTheDocument();
    expect(screen.getByText(fill(S.play.filter_darker, { d: "1.9" }))).toBeInTheDocument();
    press(S.play.round);
    setSlider(S.play.right, 130);
    await waitFor(() => expect(sliderText(S.play.right)).toMatch(/^130\b/));
    press(S.play.match);
    expect(status()).toContain(S.play.status.no_weight);
  });

  it("sets up the stripes and the full weight of the check cases", async () => {
    renderWithProviders(<SamegreyPage />);
    await grounds();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByRole("img", { name: S.view_stripes })).toBeInTheDocument();
    expect(screen.getByText(fill(S.play.filter_darker, { d: "2.2" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[4]));
    expect(await grounds()).toBeInTheDocument();
    expect(sliderText(S.play.weight)).toMatch(/^100/);
    expect(screen.getByText(fill(S.play.filter_lighter, { d: "15.6" }))).toBeInTheDocument();
  });

  it("previews the two patches, no controls", async () => {
    renderWithProviders(<SamegreyPreview paused />);
    expect(await grounds()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
