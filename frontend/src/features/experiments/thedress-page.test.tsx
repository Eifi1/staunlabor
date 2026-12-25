/**
 * The dress's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; what the three lamps leave of the same pixels; a lamp too weak to be the one; the check cases' "Set it
 * up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThedressPage, ThedressPreview } from "./thedress-page";

const X = E.thedress;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const left = (cloth: keyof typeof X.names, lace: keyof typeof X.names) =>
  fill(S.possible, { cloth: X.names[cloth], lace: X.names[lace] });
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The colour's track is logarithmic, so its value is typed. */
const typeKelvin = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.kelvin} (K)` });
  act(() => fireEvent.change(field, { target: { value } }));
  act(() => fireEvent.blur(field));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the dress of two colours", () => {
  it("draws the dress, the lamps' chart and the pair, and explains every equation", async () => {
    renderWithProviders(<ThedressPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pair })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("leaves blue and brown in white light, white and gold in cool shade, blue and black under a warm lamp", async () => {
    renderWithProviders(<ThedressPage />);
    await scene();
    expect(status()).toContain(left("blue", "brown"));
    press(X.play.cool);
    expect(status()).toContain(left("white", "gold"));
    press(X.play.warm);
    expect(status()).toContain(left("blue", "black"));
    press(X.play.white);
    expect(status()).toContain(left("blue", "brown"));
  });

  it("never changes the pixels of the dress on the left, whatever the lamp", async () => {
    renderWithProviders(<ThedressPage />);
    const drawing = await scene();
    const fills = () =>
      Array.from(drawing.querySelectorAll("[clip-path]")[0].querySelectorAll("rect"), (rect) =>
        rect.getAttribute("fill"),
      );
    const before = fills();
    press(X.play.cool);
    expect(fills()).toEqual(before);
    press(X.play.warm);
    expect(fills()).toEqual(before);
    expect(new Set(before).size).toBe(2);
  });

  it("says how bright a warm lamp must at least be when it is too weak", async () => {
    renderWithProviders(<ThedressPage />);
    await scene();
    typeKelvin("3500");
    expect(status()).toContain(fill(S.impossible, { least: "1.57" }));
    expect(screen.getByText(X.scene.impossible)).toBeInTheDocument();
    setSlider(X.play.level, 1.6);
    expect(status()).toContain(left("blue", "grey"));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<ThedressPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(left("white", "gold"));
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.level)).toMatch(/^1\.6/);
  });

  it("previews the pair, no controls", async () => {
    renderWithProviders(<ThedressPreview />);
    expect(await screen.findByRole("img", { name: X.view_pair })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
