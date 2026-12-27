/**
 * The size-weight page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; two boxes of one weight; the large one filled by the slider and by the button until both feel
 * alike; one density; the line for boxes nobody tried; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SizeweightPage, SizeweightPreview } from "./sizeweight-page";

const X = E.sizeweight;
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

describe("the small box that feels heavier", () => {
  it("draws both boxes in the hands and on the scale, the charts, and explains every equation", async () => {
    renderWithProviders(<SizeweightPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.same, { each: "375", felt: "105" }));
    expect(screen.getByText(fill(X.scene.more_small, { g: "105" }))).toBeInTheDocument();
    expect(screen.getByText(X.scene.more_alike)).toBeInTheDocument();
  });

  it("feels the small box heavier though the large one weighs more, then alike, then the large one", async () => {
    renderWithProviders(<SizeweightPage />);
    await scene();
    setSlider(X.play.large_g, 400);
    expect(status()).toContain(fill(S.against, { scale: "25", felt: "64" }));
    press(X.play.alike);
    expect(sliderText(X.play.large_g)).toMatch(/^436/);
    expect(status()).toContain(fill(S.alike, { scale: "61" }));
    setSlider(X.play.large_g, 500);
    expect(status()).toContain(fill(S.large, { scale: "125", felt: "108" }));
    setSlider(X.play.large_g, 300);
    expect(status()).toContain(fill(S.small, { scale: "75", felt: "183" }));
    press(X.play.same);
    expect(status()).toContain(fill(S.same, { each: "375", felt: "105" }));
  });

  it("feels two boxes of one density a tenth further apart than they are", async () => {
    renderWithProviders(<SizeweightPage />);
    await scene();
    press(X.play.material);
    expect(status()).toContain(fill(S.large, { scale: "200", felt: "220" }));
  });

  it("says when a box is denser than any that was tried", async () => {
    renderWithProviders(<SizeweightPage />);
    await scene();
    expect(screen.queryByText(X.play.untested)).not.toBeInTheDocument();
    setSlider(X.play.small_cm3, 500);
    expect(screen.getByText(X.play.untested)).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<SizeweightPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.small_g)).toMatch(/^275/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(fill(S.alike, { scale: "61" }));
  });

  it("previews the boxes, no controls", async () => {
    renderWithProviders(<SizeweightPreview />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
