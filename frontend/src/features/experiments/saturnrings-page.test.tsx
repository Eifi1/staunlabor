/**
 * The page of Saturn's rings against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained; which
 * edge is the faster for pieces and for a disc; the ring gone from its edge; the clock that winds the line up; the sheet of paper; the
 * check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SaturnringsPage, SaturnringsPreview } from "./saturnrings-page";
import { useTried } from "./tried";

const R = E.saturnrings;
const S = R.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const ring = () => screen.findByRole("img", { name: R.view_ring });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});
afterEach(() => vi.useRealTimers());

describe("Saturn's rings", () => {
  it("open with pieces, the inner edge the faster, every equation explained", async () => {
    renderWithProviders(<SaturnringsPage />);
    expect(await ring()).toBeInTheDocument();
    for (const name of [R.view_sight, R.view_sheet, R.view_knock]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, one in the trick, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.pieces, { inner: "22.5", outer: "16.7" }));
  });

  it("have the outer edge the faster as one disc", async () => {
    renderWithProviders(<SaturnringsPage />);
    await ring();
    pick(R.play.kinds.disc);
    await says(fill(S.disc, { inner: "13.4", outer: "24.5" }));
  });

  it("vanish from the edge, and come back aslant", async () => {
    renderWithProviders(<SaturnringsPage />);
    await ring();
    press(R.play.edge);
    expect(screen.getByRole("slider", { name: R.play.look })).toHaveValue("0");
    expect(screen.getAllByRole("status").some((element) => plain(element.textContent).includes("10 m"))).toBe(true);
    press(R.play.aslant);
    expect(screen.getByRole("slider", { name: R.play.look })).toHaveValue("27");
    await says(fill(S.pieces, { inner: "22.5", outer: "16.7" }));
  });

  it("wind the painted line up once the clock runs", async () => {
    renderWithProviders(<SaturnringsPage />);
    const view = await ring();
    expect(view.textContent).toBe("t = 0.0 h");
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press("Start");
    // Half a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 32; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(Number.parseFloat(view.textContent.replace("t = ", ""))).toBeCloseTo(1, 0);
  });

  it("show the model as thick as paper where the ring is 30 m thick", async () => {
    renderWithProviders(<SaturnringsPage />);
    await ring();
    const sheet = screen.getByRole("img", { name: R.view_sheet });
    expect(plain(sheet.textContent)).toContain("0.037 mm");
    setSlider(R.play.thick, "30");
    expect(plain(sheet.textContent)).toContain("0.110 mm");
  });

  it("set up the check cases", async () => {
    renderWithProviders(<SaturnringsPage />);
    await ring();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(screen.getByRole("radio", { name: R.play.kinds.disc })).toBeChecked();
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("radio", { name: R.play.kinds.pieces })).toBeChecked();
    expect(screen.getByRole("slider", { name: R.play.radius })).toHaveValue("112500");
  });

  it("preview the ring, no controls", async () => {
    renderWithProviders(<SaturnringsPreview paused />);
    expect(await ring()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
