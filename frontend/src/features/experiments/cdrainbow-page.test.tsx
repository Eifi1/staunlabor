/**
 * The page of the rainbow on the disc against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; what the status says at each kind of place; the three discs; the low light a Blu-ray disc needs; the swinging lamp, which
 * a reader's own angle stops; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CdrainbowPage, CdrainbowPreview } from "./cdrainbow-page";
import { useTried } from "./tried";

const R = E.cdrainbow;
const S = R.play.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const seen = (path: string, order: string, nm: string, colour: string) =>
  fill(S.colour, { path, waves: fill(S.waves, { order, nm, colour }) });
const disc = () => screen.findByRole("img", { name: R.view_disc });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.useRealTimers());

describe("the rainbow on the disc", () => {
  it("opens with a CD and orange at the place, the drawings there and every equation explained", async () => {
    renderWithProviders(<CdrainbowPage />);
    expect(await disc()).toBeInTheDocument();
    for (const name of [R.view_side, R.view_fans]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(seen("591", "1", "591", R.colours.orange));
  });

  it("says what each kind of place sends: two waves, no track, the mirror's white, a path too short or in between", async () => {
    renderWithProviders(<CdrainbowPage />);
    await disc();
    setSlider(R.play.place, "-40");
    await says(seen("1,006", "2", "503", R.colours.green));
    setSlider(R.play.place, "10");
    await says(S.clear);
    setSlider(R.play.place, "25");
    setSlider(R.play.lamp, "5");
    await says(S.mirror);
    setSlider(R.play.place, "40");
    setSlider(R.play.lamp, "0");
    await says(fill(S.near, { path: "223" }));
    setSlider(R.play.lamp, "38");
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((element) => /too short for two/.test(element.textContent ?? ""))).toBe(
        true,
      ),
    );
  });

  it("leaves a Blu-ray disc dark until lamp and eye stand low on one side", async () => {
    renderWithProviders(<CdrainbowPage />);
    await disc();
    pick(R.play.discs.bluray);
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((element) => /No visible wave is that short/.test(element.textContent ?? "")),
      ).toBe(true),
    );
    press(R.play.low);
    expect(screen.getByRole("slider", { name: R.play.lamp })).toHaveValue("60");
    expect(screen.getByRole("slider", { name: R.play.eye })).toHaveValue("50");
    await says(seen("504", "1", "504", R.colours.green));
  });

  it("swings the lamp, and leaves an angle the reader sets alone", async () => {
    renderWithProviders(<CdrainbowPage />);
    await disc();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press("Start");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const lamp = screen.getByRole("slider", { name: R.play.lamp });
    expect(Number((lamp as HTMLInputElement).value)).toBeGreaterThan(30);
    fireEvent.focus(lamp);
    setSlider(R.play.lamp, "-10");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(lamp).toHaveValue("-10");
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<CdrainbowPage />);
    await disc();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: R.play.discs.dvd })).toBeChecked();
    await says(seen("559", "1", "559", R.colours.green));
    act(() => fireEvent.click(buttons[5]));
    await says(seen("504", "1", "504", R.colours.green));
    act(() => fireEvent.click(buttons[2]));
    await says(seen("591", "1", "591", R.colours.orange));
  });

  it("previews the disc, no controls", async () => {
    renderWithProviders(<CdrainbowPreview paused />);
    expect(await disc()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
