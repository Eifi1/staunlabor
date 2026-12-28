/**
 * The page `lighthouse` against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the three buttons and what they make of glass and beam; a slider; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LighthousePage, LighthousePreview } from "./lighthouse-page";

const X = E.lighthouse;
const P = X.play;
const S = P.status;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lens = () => screen.findByRole("img", { name: X.view_lens });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));
const says = (line: string) => expect(status()).toHaveTextContent(line);
const ELEVEN = fill(S.cut, { steps: "11", kg: "51", whole: "405", gain: "120", was: "66" });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the lens in steps", () => {
  it("draws the lens, the ship's view and the weights, and explains every equation", async () => {
    renderWithProviders(<LighthousePage />);
    const drawing = await lens();
    for (const name of [X.view_face, X.view_steps]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(ELEVEN);
    expect(drawing).toHaveTextContent(X.scene.left_out);
    // Thirteen rays, whatever the steps.
    expect(drawing.querySelectorAll("polyline")).toHaveLength(13);
  });

  it("shows the whole lens, of old glass and of clear", async () => {
    renderWithProviders(<LighthousePage />);
    const drawing = await lens();
    press(P.pictures.whole);
    says(fill(S.whole, { kg: "405", cm: "31.0", gain: "66" }));
    expect(drawing).not.toHaveTextContent(X.scene.left_out);
    press(P.pictures.clear);
    says(fill(S.whole, { kg: "405", cm: "31.0", gain: "164" }));
    press(P.pictures.eleven);
    says(ELEVEN);
  });

  it("saves more glass with more steps, and draws a ring for each", async () => {
    renderWithProviders(<LighthousePage />);
    await lens();
    setSlider(P.sliders.steps, 40);
    says(fill(S.cut, { steps: "40", kg: "28", whole: "405", gain: "126", was: "66" }));
    // The middle disc and the flame beside thirty-nine rings.
    expect(screen.getByRole("img", { name: X.view_face }).querySelectorAll("circle")).toHaveLength(41);
  });

  it("sets up the example with the fifth ring", async () => {
    renderWithProviders(<LighthousePage />);
    await lens();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.sliders.angle_deg)).toMatch(/^41\.5/));
    expect(sliderText(P.sliders.steps)).toMatch(/^5\b/);
  });

  it("previews the lens in eleven steps, no controls", async () => {
    renderWithProviders(<LighthousePreview paused />);
    expect(await lens()).toHaveTextContent(X.scene.left_out);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
