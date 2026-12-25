/**
 * The page of the heavier, the smaller against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the common star at the
 * start, one near the limit and one past it, of carbon and of iron; Sirius B beside its measured
 * radius; matter poured on until the star falls in; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhitedwarfPage, WhitedwarfPreview } from "./whitedwarf-page";

const X = E.whitedwarf;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Every status region's words together: the frame may have one of its own. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the heavier, the smaller", () => {
  it("draws the star, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<WhitedwarfPage />);
    const view = await scene();
    for (const name of [X.view_chart, X.view_carry]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.stands, { mass: "0.60", km: "8,841", tonnes: "3.2" }));
    expect(within(view).getByText(fill(X.scene.radius, { km: "8,841" }))).toBeInTheDocument();
  });

  it("shrinks as it gets heavier, and past the limit does not stand", async () => {
    renderWithProviders(<WhitedwarfPage />);
    const view = await scene();
    setSlider(X.play.mass, "1.4");
    await waitFor(() => expect(status()).toContain(fill(S.near, { speed: "99.55", limit: "1.46" })));
    expect(within(view).getByText(fill(X.scene.radius, { km: "1,986" }))).toBeInTheDocument();
    setSlider(X.play.mass, "1.5");
    await waitFor(() => expect(status()).toContain(fill(S.over_carbon, { mass: "1.50", limit: "1.46" })));
    expect(within(view).getByText(X.scene.none)).toBeInTheDocument();
  });

  it("lets a star of iron fall in earlier", async () => {
    renderWithProviders(<WhitedwarfPage />);
    await scene();
    setSlider(X.play.mass, "1.3");
    await waitFor(() => expect(status()).toContain("3,245"));
    choose(X.play.matters.iron);
    await waitFor(() => expect(status()).toContain(fill(S.over_iron, { mass: "1.30", limit: "1.26" })));
  });

  it("puts Sirius B's measured radius beside its own", async () => {
    renderWithProviders(<WhitedwarfPage />);
    await scene();
    choose(X.stars.sirius);
    const measured = fill(S.measured, { star: X.stars.sirius, km: "5,634", error: "32" });
    await waitFor(() => expect(status()).toContain(measured));
    expect(status()).toContain("5,583");
  });

  it("pours matter on until the star falls in, and starts again", { timeout: 180_000 }, async () => {
    renderWithProviders(<WhitedwarfPage />);
    const view = await scene();
    setSlider(X.play.mass, "1.44");
    await waitFor(() => expect(sliderText(X.play.mass)).toMatch(/^1\.44\b/));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await waitFor(() => expect(within(view).getByText(X.scene.none)).toBeInTheDocument(), { timeout: 60_000 });
    expect(status()).toContain(fill(S.over_carbon, { mass: "1.46", limit: "1.46" }));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(within(view).queryByText(X.scene.none)).not.toBeInTheDocument());
  });

  it("sets a check case up, its mass and its matter", async () => {
    renderWithProviders(<WhitedwarfPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.matters.iron })).toBeChecked());
    expect(sliderText(X.play.mass)).toMatch(/^1\.20\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.mass)).toMatch(/^1\.02\b/));
    expect(screen.getByRole("radio", { name: X.play.matters.carbon })).toBeChecked();
  });

  it("previews the star under the stream, without a control", async () => {
    renderWithProviders(<WhitedwarfPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
