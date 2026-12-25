/**
 * The page "Why mountains have roots" against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the iceberg, the mountains and the land
 * under the ice, each with its drawings; every equation explained; a slice off the
 * top and its rise; the ice gone and today; the check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Words } from "@/test/catalogue";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IcebergPage, IcebergPreview } from "./iceberg-page";

const M = E.iceberg;
const P = M.play;
const CASES = E.checks.cases.iceberg;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line above the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const berg = () => screen.findByRole("img", { name: M.view_berg });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Long enough for any of the page's films. */
const film = { timeout: 60_000 };

/** A check case's "Set it up", by the case's title. */
async function setUp(title: string) {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  const at = Object.values<Words>(CASES).findIndex((c) => c.title === title);
  act(() => fireEvent.click(buttons[at]));
}

beforeEach(() => mockExperiments());

describe("why mountains have roots", () => {
  it("draws the iceberg, the slices' chart and Airy's raft, every equation explained", async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    for (const name of [M.view_slices, M.view_raft]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(P.status.rest_berg, { above: "50", below: "425" }));
    expect(button(P.undo)).toBeDisabled();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("a slice off the iceberg: the rest rises, and the top ends up a metre lower", { timeout: 180_000 }, async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    press(P.off_berg);
    expect(status()).toBe(P.status.rising);
    const cut = fill(P.status.cut_berg, { slice: "10", top: "1.05", lift: "8.95" });
    await waitFor(() => expect(status()).toBe(cut), film);
    press(P.undo);
    expect(status()).toBe(fill(P.status.rest_berg, { above: "50", below: "425" }));
    press(P.on_berg);
    expect(status()).toBe(P.status.sinking);
  });

  it("the mountains' kilometre, as the check case sets it up", async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    await setUp(CASES.slice.title);
    const cut = fill(P.status.cut_mountain, { slice: "1", top: "0.167", lift: "0.833" });
    await waitFor(() => expect(status()).toBe(cut));
    expect(screen.getByRole("img", { name: M.view_mountain })).toBeInTheDocument();
    expect(button(P.undo)).toBeEnabled();
    // A new height is a new mountain, nothing cut from it yet.
    setSlider(P.height_mountain, "0.5");
    await waitFor(() => expect(status()).toContain(fill(P.status.rest_mountain, { above: "0.5", below: "2.5" })));
    expect(status()).toContain(P.status.too_low);
    expect(button(P.off_mountain)).toBeDisabled();
  });

  it("the land under the ice: pressed down, and today still rising", async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    pick(P.thing_sheet);
    expect(await screen.findByRole("img", { name: M.view_sheet })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_rise })).toBeInTheDocument();
    expect(status()).toBe(fill(P.status.frozen, { ice: "3,000", dent: "834" }));
    press(P.today);
    const today = { years: "10,000", risen: "801", left: "32", rate: "10.5" };
    await waitFor(() => expect(status()).toBe(fill(P.status.land_at, today)));
    // Tougher rock keeps the year and rises faster today.
    setSlider(P.viscosity, "10");
    await waitFor(() => expect(status()).toContain("26.7 mm"));
    press(P.melt);
    expect(status()).toBe(P.status.land_rising);
    press(P.undo);
    expect(status()).toContain("3,000 m");
  });

  it("no iceberg is raised above the slider's end", async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    setSlider(P.height_berg, "170");
    await waitFor(() => expect(button(P.on_berg)).toBeDisabled());
    expect(button(P.off_berg)).toBeEnabled();
  });

  it("sets up an iceberg and a land from the check cases", async () => {
    renderWithProviders(<IcebergPage />);
    await berg();
    await setUp(CASES.bothnia.title);
    await waitFor(() => expect(status()).toContain("10.5 mm"));
    await setUp(CASES.nine_tenths.title);
    await waitFor(() => expect(status()).toBe(fill(P.status.rest_berg, { above: "50", below: "438" })));
  });

  it("previews the iceberg, no controls", async () => {
    renderWithProviders(<IcebergPreview paused />);
    expect(await berg()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
