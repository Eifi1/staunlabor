/**
 * The page of what a lightning rod protects against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the scene, the
 * chart, every equation explained; one rod in the middle and a flash at the
 * roof's edge at first; two rods, then a weak flash between them; no rod; the
 * ground; a check case's "Set it up"; the ball rolling; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightningrodPage, LightningrodPreview } from "./lightningrod-page";

const P = E.lightningrod;
const S = P.play.status;
const open = (share: string) => S.open.replace("{{share}}", share);
const said = (what: string, roof: string) =>
  waitFor(() => expect(screen.getByText(`${what} ${roof}`)).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("what a lightning rod protects", () => {
  it("draws the house and the chart, every equation explained, the roof's edge struck at first", async () => {
    renderWithProviders(<LightningrodPage />);
    const view = await scene();
    expect(view.querySelectorAll("[data-rod]")).toHaveLength(1);
    // The roof's two edges, bare in spite of the rod.
    expect(view.querySelectorAll("[data-open]")).toHaveLength(2);
    expect(view.querySelectorAll("[data-shadow]")).toHaveLength(1);
    expect(screen.getByRole("img", { name: P.view_chart }).querySelectorAll("polyline")).toHaveLength(1);
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await said(S.edge, open("63"));
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(P.levels.caption)).toBeInTheDocument();
  });

  it("keeps the strong flash off with two rods at the edges, and lets the weak one between them", async () => {
    renderWithProviders(<LightningrodPage />);
    const view = await scene();
    press(P.play.pair);
    await said(S.rod, S.safe);
    expect(view.querySelectorAll("[data-open]")).toHaveLength(0);
    press(P.play.weak);
    setSlider(P.play.leader, "0");
    await said(S.roof, open("13"));
    expect(view.querySelectorAll("[data-open]")).toHaveLength(1);
  });

  it("says that a house without a rod is struck itself, and that no height would do", async () => {
    renderWithProviders(<LightningrodPage />);
    await scene();
    setSlider(P.play.rods, "0");
    await said(S.edge, S.bare);
    expect(screen.getByText(P.play.needed_none)).toBeInTheDocument();
    setSlider(P.play.rods, "1");
    press(P.play.weak);
    expect(await screen.findByText(P.play.needed_never)).toBeInTheDocument();
  });

  it("strikes the ground far from the house", async () => {
    renderWithProviders(<LightningrodPage />);
    await scene();
    setSlider(P.play.leader, "50");
    await said(S.ground, open("63"));
  });

  it("sets up the check case of the flash that slips between the rods", async () => {
    renderWithProviders(<LightningrodPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await said(S.roof, open("5"));
  });

  it("lets the ball roll once asked", { timeout: 180_000 }, async () => {
    renderWithProviders(<LightningrodPage />);
    await scene();
    await said(S.edge, open("63"));
    press("Run");
    // From 25 m out it rolls on to where it touches the ground first.
    await waitFor(() => expect(screen.getByText(`${S.ground} ${open("63")}`)).toBeInTheDocument(), {
      timeout: 60_000,
    });
  });

  it("previews the rolling ball, no controls", async () => {
    renderWithProviders(<LightningrodPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
