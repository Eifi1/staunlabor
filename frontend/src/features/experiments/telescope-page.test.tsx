/**
 * The telescope's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * both views, the chart and every equation explained; 40 times and upside down at the start, 4.3 km; as much as
 * the lens gives, and empty beyond; Galilei's upright and narrow; a wider lens finer; light past the pupil;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TelescopePage, TelescopePreview } from "./telescope-page";
import { useTried } from "./tried";

const T = E.telescope;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the sliders: how large, which way up, how fine. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" km"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: T.view_eyepiece });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the telescope of two lenses", () => {
  it("draws both views and the chart, every equation explained, 40 times and upside down at first", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    expect(screen.getByRole("img", { name: T.view_rays })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(`${fill(S.kepler, { power: "40" })} ${fill(S.lens, { km: "4.3" })}`);
    expect(screen.getByText(T.at.sun)).toBeInTheDocument();
  });

  it("draws the piece of moon as its caption says: 120 km across, craters of 85, 20, 10 and 5 km", async () => {
    renderWithProviders(<TelescopePage />);
    const drawing = await view();
    const frame = drawing.querySelector('circle[cx="300"]');
    const piece = [...drawing.querySelectorAll("g")].find((g) =>
      g.getAttribute("transform")?.startsWith(`translate(300 ${frame?.getAttribute("cy")}) scale(`),
    );
    const scale = Number(/scale\(([\d.]+)\)/.exec(piece?.getAttribute("transform") ?? "")?.[1]);
    expect((2 * Number(frame?.getAttribute("r"))) / scale).toBeCloseTo(120, 9);
    // Each crater's first circle is its rim; the peak's circles follow the ground and are no first children.
    const wide = [...(piece?.querySelectorAll("circle:first-child") ?? [])].map((c) => 2 * Number(c.getAttribute("r")));
    expect([...new Set(wide)].sort((a, b) => b - a)).toEqual([85, 20, 10, 5]);
    expect(T.play.caption).toMatch(/85 km like Tycho.* 20, 10 and 5 km/);
  });

  it("sets as much as the lens gives, and shows that more is empty", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    press(T.play.fit);
    await waitFor(() => expect(status()).toBe(`${fill(S.kepler, { power: "26" })} ${fill(S.lens, { km: "4.3" })}`));
    press(T.play.most);
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.kepler, { power: "200" })} ${fill(S.empty, { km: "4.3", fit: "26" })}`),
    );
    press(T.play.again);
    await waitFor(() => expect(status()).toContain(fill(S.kepler, { power: "40" })));
  });

  it("stands upright through Galilei's eyepiece and shows less of the sky", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("radio", { name: T.play.galilei })));
    await waitFor(() => expect(status()).toContain(fill(S.galilei, { power: "40" })));
  });

  it("shows finer with a wider lens, and more still under a stronger eyepiece", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    setSlider(T.play.aperture, "100");
    await waitFor(() => expect(status()).toContain(fill(S.eye, { km: "2.8" })));
    press(T.play.fit);
    await waitFor(() => expect(status()).toContain(fill(S.lens, { km: "2.6" })));
  });

  it("says so where light misses the pupil", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    setSlider(T.play.objective, "200");
    setSlider(T.play.aperture, "100");
    await waitFor(() => expect(status()).toContain(fill(S.wasted, { bundle: "12.5", km: "14.0" })));
  });

  it("sets up the binoculars and Galilei's telescope", async () => {
    renderWithProviders(<TelescopePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(fill(S.kepler, { power: "8.0" })));
    expect(sliderText(T.play.aperture)).toMatch(/^30\b/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(S.galilei, { power: "30" })));
  });

  it("previews the moon in the eyepiece, no controls", async () => {
    renderWithProviders(<TelescopePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
