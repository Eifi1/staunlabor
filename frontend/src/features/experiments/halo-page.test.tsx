/**
 * The page of the ring round the Sun against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * what the status says of a crystal that turns the light further than it must, just as little as it can, or lets none out; flat crystals
 * and the Sun too high for them; more crystals once it runs; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HaloPage, HaloPreview } from "./halo-page";
import { useTried } from "./tried";

const R = E.halo;
const S = R.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const sky = () => screen.findByRole("img", { name: R.view_sky });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A tile's words but for its name: its value and its note. */
function tile(label: string) {
  let node: HTMLElement | null = screen.getByText(label);
  const value = () => plain(node?.textContent).replace(label, "");
  while (node && !value().trim()) node = node.parentElement;
  return value();
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.useRealTimers());

describe("the ring round the Sun", () => {
  it("opens with a crystal that turns the light further than it must, every equation explained", async () => {
    renderWithProviders(<HaloPage />);
    expect(await sky()).toBeInTheDocument();
    for (const name of [R.view_crystal, R.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.out, { away: "24.7", least: "21.8", met: "41" }));
  });

  it("finds the least turn by its button, and says where no light leaves", async () => {
    renderWithProviders(<HaloPage />);
    await sky();
    press(R.play.least);
    expect(screen.getByRole("slider", { name: R.play.met })).toHaveValue("41");
    await says(fill(S.edge, { away: "21.8" }));
    expect(screen.getByRole("button", { name: R.play.least })).toBeDisabled();
    setSlider(R.play.met, "10");
    await says(fill(S.lost, { first: "13.5" }));
    expect(screen.getByText(R.crystal.none)).toBeInTheDocument();
  });

  it("lays the crystals flat: mock suns further out, and none under a high Sun", async () => {
    renderWithProviders(<HaloPage />);
    await sky();
    pick(R.play.kinds.flat);
    await says(fill(S.out, { away: "26.9", least: "24.8", met: "44" }));
    press(R.play.least);
    await says(fill(S.edge_flat, { away: "24.8" }));
    setSlider(R.play.sun, "65");
    await says(fill(S.high, { sun: "65", limit: "60.8" }));
    expect(screen.getByRole("button", { name: R.play.least })).toBeDisabled();
  });

  it("lets more crystals glint once it runs", async () => {
    renderWithProviders(<HaloPage />);
    await sky();
    expect(tile(R.play.drawn_tile)).toContain("600");
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press("Start");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(tile(R.play.drawn_tile)).not.toContain("600");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<HaloPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: R.play.kinds.flat })).toBeChecked();
    await says(fill(S.edge_flat, { away: "27.6" }));
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: R.play.kinds.tumbling })).toBeChecked();
    await says(fill(S.edge, { away: "21.7" }));
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<HaloPreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
