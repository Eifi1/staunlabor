/**
 * The page why geese fly in a wedge against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the wedge at its start, at its best gap and close up; two geese one exactly behind
 * the other; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { VformationPage, VformationPreview } from "./vformation-page";

const X = E.vformation;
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
  useTried.getState().forget();
  mockExperiments();
});

describe("why geese fly in a wedge", () => {
  it("draws the wedge, the chart and the trick, every equation explained, the first goose spared least", async () => {
    renderWithProviders(<VformationPage />);
    await scene();
    for (const name of [X.view_chart, X.view_air, X.view_share])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(`${fill(S.mean, { geese: "7", mean: "32" })} ${fill(S.first_least, { least: "6" })}`);
  });

  it("spares the wedge two thirds at the best gap", async () => {
    renderWithProviders(<VformationPage />);
    await scene();
    press(X.play.best_place);
    expect(sliderText(X.play.gap)).toMatch(/14\b/);
    expect(status()).toContain(`${fill(S.mean, { geese: "7", mean: "68" })} ${fill(S.first_least, { least: "7" })}`);
  });

  it("closer up gives the first goose more and the wedge no more", async () => {
    renderWithProviders(<VformationPage />);
    await scene();
    setSlider(X.play.behind, 0.5);
    expect(status()).toContain(`${fill(S.mean, { geese: "7", mean: "32" })} ${fill(S.first_least, { least: "23" })}`);
  });

  it("makes the goose exactly behind another pay, and brings its wing back out for a wedge", async () => {
    renderWithProviders(<VformationPage />);
    await scene();
    press(X.play.straight);
    expect(status()).toContain(fill(S.pays, { rear: "203", front: "3" }));
    expect(sliderText(X.play.geese)).toMatch(/^2\b/);
    // A wedge's arms must not meet: the gap goes back to the least a wedge can fly.
    setSlider(X.play.geese, 7);
    expect(sliderText(X.play.gap)).toMatch(/45\b/);
    expect(status()).toContain("7");
  });

  it("sets up two geese a whole span apart", async () => {
    renderWithProviders(<VformationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(fill(S.spared, { rear: "5", front: "1" }));
  });

  it("previews the wedge, no controls", async () => {
    renderWithProviders(<VformationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
