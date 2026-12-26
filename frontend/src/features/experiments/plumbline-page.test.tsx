/**
 * The plumb line's page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * the Earth weighed, the status in its cases, the mountains' buttons; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PlumblinePage, PlumblinePreview } from "./plumbline-page";
import { useTried } from "./tried";

const W = E.plumbline;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const status = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lean = (one: string, both: string) => fill(W.play.status.lean, { lean: one, sum: both });
const measured = { measured: "11.6″" };
const TOO_MUCH = `${lean("10.39″", "20.78″")} ${fill(W.play.status.too_much, measured)}`;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the mountain that pulls the plumb line", () => {
  it("opens on an Earth as light as the mountain's rock, every equation explained", async () => {
    renderWithProviders(<PlumblinePage />);
    const view = await scene();
    await says(TOO_MUCH);
    expect(plain(view.textContent ?? "")).toContain("10.39″");
    expect(screen.getByRole("img", { name: W.view_place })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_earth })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("weighs the Earth: 4.48 g/cm³ fit the measured lean, today's 5.515 are too many for it", async () => {
    renderWithProviders(<PlumblinePage />);
    await scene();
    press(W.play.weigh);
    await says(`${lean("5.80″", "11.60″")} ${fill(W.play.status.match, { ...measured, times: "1.8" })}`);
    expect(sliderText(W.play.earth)).toMatch(/4\.48/);
    setSlider(W.play.earth, 5.515);
    await says(`${lean("4.71″", "9.42″")} ${fill(W.play.status.too_little, measured)}`);
  });

  it("hangs straight on the top and leans most at the strongest pull", async () => {
    renderWithProviders(<PlumblinePage />);
    await scene();
    setSlider(W.play.place, 100);
    await says(plain(W.play.status.top));
    press(W.play.strongest);
    await waitFor(() => expect(sliderText(W.play.place)).toMatch(/32\.9/));
  });

  it("goes to Newton's half ball and to the pyramid and back", async () => {
    renderWithProviders(<PlumblinePage />);
    await scene();
    press(W.play.mountain_newton);
    await says(lean("78.16″", "156.31″"));
    press(W.play.mountain_pyramid);
    await says(lean("0.83″", "1.66″"));
    press(W.play.mountain_schiehallion);
    await says(TOO_MUCH);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<PlumblinePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(lean("7.34″", "14.68″"));
    act(() => fireEvent.click(buttons[5]));
    await says(lean("0.83″", "1.66″"));
  });

  it("previews the lines on the mountain, no controls", async () => {
    renderWithProviders(<PlumblinePreview paused />);
    expect(plain((await scene()).textContent ?? "")).toContain("″");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
