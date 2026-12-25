/**
 * The tree's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing
 * and the chart, every equation explained; the wind raised until the stiff tree lies and the other stands, then until
 * both lie; the thin tree; a check case's "Set it up"; and the preview.
 *
 * The storm waits for its button, so nothing moves before.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TreewindPage, TreewindPreview } from "./treewind-page";

const X = E.treewind;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the tree in the wind", () => {
  it("draws the two trees and the chart, every equation explained", async () => {
    renderWithProviders(<TreewindPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.both_stand, { percent: "74" }));
    expect(screen.getByText(fill(X.scene.stands, { percent: "30" }))).toBeInTheDocument();
  });

  it("fells the stiff tree first and the yielding one later", async () => {
    renderWithProviders(<TreewindPage />);
    await scene();
    setSlider(X.play.wind, 90);
    expect(status()).toContain(fill(S.one_down, { percent: "50" }));
    expect(screen.getAllByText(X.scene.uprooted)).toHaveLength(1);
    setSlider(X.play.wind, 130);
    expect(status()).toContain(fill(S.both_down, { stiff: "85", gives: "120" }));
    expect(screen.getAllByText(X.scene.uprooted)).toHaveLength(2);
    pick(X.play.deep);
    pick(X.play.spruce);
    expect(status()).toContain(fill(S.both_down, { stiff: "71", gives: "89" }));
  });

  it("carries the same on both in a light wind, and nothing in a calm", async () => {
    renderWithProviders(<TreewindPage />);
    await scene();
    setSlider(X.play.wind, 30);
    expect(status()).toContain(S.same);
    setSlider(X.play.wind, 0);
    expect(status()).toContain(S.calm);
  });

  it("snaps a tall thin spruce before its crown folds", async () => {
    renderWithProviders(<TreewindPage />);
    await scene();
    pick(X.play.spruce);
    setSlider(X.play.height, 35);
    setSlider(X.play.diameter, 15);
    setSlider(X.play.wind, 30);
    expect(status()).toContain(fill(S.thin, { gives: "23" }));
    expect(screen.getAllByText(X.scene.snapped)).toHaveLength(2);
  });

  it("sets up the check at 90 km/h", async () => {
    renderWithProviders(<TreewindPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[1]));
    expect(status()).toContain(fill(S.one_down, { percent: "50" }));
  });

  it("shows only the trees in the preview, the stiff one down", async () => {
    renderWithProviders(<TreewindPreview paused />);
    await scene();
    expect(screen.getAllByText(X.scene.uprooted)).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
