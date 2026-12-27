/**
 * The page of the shadow with a halo against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * what the status says of a shadow within the first red ring, as far as it and beyond it; the way to the Sun, without an aeroplane; the
 * climb; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GloryPage, GloryPreview } from "./glory-page";
import { useTried } from "./tried";

const R = E.glory;
const S = R.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const rings = (name: string = R.view_glory) => screen.findByRole("img", { name });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.useRealTimers());

describe("the shadow with a halo", () => {
  it("opens with the shadow within the first red ring, every equation explained", async () => {
    renderWithProviders(<GloryPage />);
    expect(await rings()).toBeInTheDocument();
    for (const name of [R.view_way, R.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.inside, { ring: "2.1", reach: "1.6" }));
  });

  it("keeps the ring as the aeroplane comes lower and its shadow grows beyond it", async () => {
    renderWithProviders(<GloryPage />);
    await rings();
    setSlider(R.play.cloud, "100");
    await says(fill(S.over, { ring: "2.1", reach: "12.7" }));
    setSlider(R.play.cloud, "610");
    await says(fill(S.same, { ring: "2.1" }));
  });

  it("shows smaller droplets' larger ring", async () => {
    renderWithProviders(<GloryPage />);
    await rings();
    setSlider(R.play.radius, "4");
    await says(fill(S.inside, { ring: "5.2", reach: "1.6" }));
  });

  it("looks towards the Sun: rings of their own, no aeroplane to climb or to sit in", async () => {
    renderWithProviders(<GloryPage />);
    await rings();
    pick(R.play.sides.corona);
    expect(await rings(R.view_corona)).toBeInTheDocument();
    await says(fill(S.corona, { ring: "1.6" }));
    expect(screen.queryByRole("slider", { name: R.play.seat })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("climbs once it is started", async () => {
    renderWithProviders(<GloryPage />);
    await rings();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press("Start");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(Number((screen.getByRole("slider", { name: R.play.cloud }) as HTMLInputElement).value)).toBeGreaterThan(800);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<GloryPage />);
    await rings();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: R.play.sides.corona })).toBeChecked();
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByRole("radio", { name: R.play.sides.glory })).toBeChecked();
    await says(fill(S.inside, { ring: "4.4", reach: "1.6" }));
  });

  it("previews the rings, no controls", async () => {
    renderWithProviders(<GloryPreview paused />);
    expect(await rings()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
