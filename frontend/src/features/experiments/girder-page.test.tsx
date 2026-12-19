/**
 * The plank's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the scene, the section and the trick's drawing,
 * every equation explained; the flat spruce plank sagging 43.3 mm under 30 kg;
 * on edge 0.97 mm, compared with flat; one kilogram past breaking it breaks, and
 * holds the same load at a quarter of the span;
 * steel yields; a load on a support; the check cases' "Set it up"; the preview.
 *
 * The load walks only when started, so no frame runs here.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GirderPage, GirderPreview } from "./girder-page";

const G = E.girder;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: whether the plank holds, and what breaks it. */
const status = () =>
  screen.getAllByRole("status").find((element) => /plank|load/i.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => {
  mockExperiments();
});

describe("the plank, flat and on edge", () => {
  it("draws the plank, its section and the trick, every equation explained, sagging 43.3 mm flat", async () => {
    renderWithProviders(<GirderPage />);
    await scene();
    expect(screen.getByRole("img", { name: G.view_section })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: G.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(G.play.status.holds_wood, { sag: "43.3 mm", share: "12.3", kg: "273 kg" }));
    expect(sliderText(G.play.load)).toMatch(/^30\b/);
    expect(screen.getByText(G.model.middle_numbers)).toBeInTheDocument();
    expect(screen.getByText(G.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(G.play.enlarged, { n: "10" }))).toBeInTheDocument();
  });

  it("stood on its edge sags under a millimetre, and says what it would flat", async () => {
    renderWithProviders(<GirderPage />);
    await scene();
    pick(G.play.sections.edge);
    await waitFor(() =>
      expect(status()).toBe(fill(G.play.status.holds_wood, { sag: "0.97 mm", share: "1.9", kg: "1,845 kg" })),
    );
    expect(screen.getByText(fill(G.play.compare, { mid: "0.97 mm", flat: "43.3 mm" }))).toBeInTheDocument();
    // The enlargement stays the flat plank's, so the bend all but vanishes.
    expect(screen.getByText(fill(G.play.enlarged, { n: "10" }))).toBeInTheDocument();
  });

  it("breaks one kilogram past what it bears, and bears the same at a quarter of the span", async () => {
    renderWithProviders(<GirderPage />);
    await scene();
    press(G.play.to_break);
    const broken = fill(G.play.status.breaks_wood, { stress: "68.2 MPa", strength: "68 MPa" });
    await waitFor(() => expect(status()).toBe(broken));
    expect(screen.getByText(G.play.breaks_word)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: G.play.to_break })).toBeDisabled();
    // Galileo's knee: off the middle it takes more to break it, 366 kg at a quarter.
    setSlider(G.play.place, "0.75");
    await waitFor(() => expect(status()).toMatch(/^The plank holds: .* under 366 kg at this place\.$/));
  });

  it("makes the plank of steel, which yields rather than breaks, and puts the load on a support", async () => {
    renderWithProviders(<GirderPage />);
    await scene();
    const material = screen.getByRole("combobox", { name: G.play.material });
    act(() => fireEvent.change(material, { target: { value: "steel" } }));
    await waitFor(() =>
      expect(status()).toBe(fill(G.play.status.holds_steel, { sag: "7.22 mm", share: "9.8", kg: "950 kg" })),
    );
    setSlider(G.play.place, "0");
    await waitFor(() => expect(status()).toBe(fill(G.play.status.support, { sag: "5.38 mm" })));
  });

  it("sets up the checks: the plank on edge without its own weight, and its own weight alone", async () => {
    renderWithProviders(<GirderPage />);
    await scene();
    await setUp(1);
    await waitFor(() =>
      expect(status()).toBe(fill(G.play.status.holds_wood, { sag: "0.83 mm", share: "1.6", kg: "1,849 kg" })),
    );
    await setUp(3);
    await waitFor(() =>
      expect(status()).toBe(fill(G.play.status.holds_wood, { sag: "6.48 mm", share: "1.5", kg: "273 kg" })),
    );
  });

  it("previews the load walking across, no controls", async () => {
    renderWithProviders(<GirderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
