/**
 * The page of the drop that jumps back against the engine's defaults (`src/test/experiments.ts`): both drawings, every equation explained;
 * the drop run to its end; every status with a fall that gives it; ethanol; the needle's button; a check case's "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DropjetPage, DropjetPreview } from "./dropjet-page";

const X = E.dropjet;
const S = X.play.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line, by its text: the kit's tiles have status regions, too. */
const said = (line: string, values: Record<string, string>) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(plain(fill(line, values))),
  );
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A liquid, whichever role the kit's group gives its button. */
const choose = (name: string) =>
  act(() => fireEvent.click(screen.queryByRole("radio", { name }) ?? screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const START = { height: "50.0 cm", impact: "3.0 m/s", jet: "1.4 m/s" };

beforeEach(() => {
  mockExperiments();
});

describe("the drop that jumps back", () => {
  it("holds a drop above the pool, every equation explained", async () => {
    renderWithProviders(<DropjetPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByTestId("falling")).toBeInTheDocument();
    expect(screen.queryByTestId("thrown")).not.toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.cavity, START);
  });

  it("lets it fall, and a new drop flies off the jet", { timeout: 180_000 }, async () => {
    renderWithProviders(<DropjetPage />);
    await scene();
    press(/^(start|run)$/i);
    await waitFor(() => expect(screen.getByTestId("thrown")).toBeInTheDocument(), { timeout: 60_000 });
    expect(screen.queryByTestId("falling")).not.toBeInTheDocument();
  });

  it("says what comes of every kind of fall", async () => {
    renderWithProviders(<DropjetPage />);
    await scene();
    setSlider(X.play.height, 5);
    await said(S.none, { height: "5.0 cm", impact: "1.0 m/s" });
    expect(screen.queryByText(X.play.tiles.jet)).not.toBeInTheDocument();
    // The crater's formula does not reach so slow an impact: a rough radius, no share of the energy.
    expect(screen.getByText(X.play.tiles.crater_rough)).toBeInTheDocument();
    expect(screen.queryByText(X.play.tiles.crater_pct)).not.toBeInTheDocument();
    setSlider(X.play.height, 10);
    await said(S.slow, { height: "10.0 cm", impact: "1.4 m/s", jet: "0.7 m/s" });
    setSlider(X.play.height, 15);
    await said(S.mixed, { height: "15.0 cm", impact: "1.7 m/s", low: "0.6 m/s", high: "3.2 m/s" });
    setSlider(X.play.height, 100);
    await said(S.cavity, { height: "100.0 cm", impact: "4.2 m/s", jet: "1.1 m/s" });
  });

  it("shoots a needle at more than twice the drop's speed from the button's height", async () => {
    renderWithProviders(<DropjetPage />);
    await scene();
    press(X.play.needle);
    const needle = {
      height: "22.0 cm",
      impact: "2.0 m/s",
      jet: "5.1 m/s",
      times: "2.5",
      low: "2.4 m/s",
      high: "6.5 m/s",
    };
    await said(S.needle, needle);
    expect(screen.queryByText(X.play.tiles.rise)).not.toBeInTheDocument();
  });

  it("jets more slowly in ethanol, whose new drop nobody measured", async () => {
    renderWithProviders(<DropjetPage />);
    await scene();
    expect(screen.getByText(X.play.tiles.drop)).toBeInTheDocument();
    choose(X.play.ethanol);
    await said(S.cavity, { ...START, jet: "0.9 m/s" });
    expect(screen.queryByText(X.play.tiles.drop)).not.toBeInTheDocument();
    setSlider(X.play.height, 2);
    await said(S.none_ethanol, { height: "2.0 cm", impact: "0.6 m/s" });
  });

  it("sets up the check case in ethanol", async () => {
    renderWithProviders(<DropjetPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await said(S.cavity, { ...START, jet: "0.9 m/s" });
  });

  it("previews the scene, no controls", async () => {
    renderWithProviders(<DropjetPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("pool")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
