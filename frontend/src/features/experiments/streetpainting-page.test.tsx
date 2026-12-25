/**
 * The painted hole's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * three drawings, every equation explained; the painting as the pit from the painter's spot, leaning from aside, flatter
 * for a lower eye; the block with its own figures; the true thing in its place; the way back to the spot; the walk; the
 * check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StreetpaintingPage, StreetpaintingPreview } from "./streetpainting-page";
import { useTried } from "./tried";

const M = E.streetpainting;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_eye });
/** One of the page's status lines is this one. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the hole in the pavement", () => {
  it("draws the painting, its plan and its cut, every equation explained, a pit from the painter's spot", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_plan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_cut })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.pit_same, { built: "1.00" }));
  });

  it("leans from aside, is flatter for a lower eye, and is itself again back at the spot", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    setSlider(M.play.aside_m, "0.8");
    await says(fill(S.pit_leans, { lean: "26.6", size: "1.00" }));
    press(M.play.spot);
    await says(fill(S.pit_same, { built: "1.00" }));
    setSlider(M.play.viewer_m, "1.2");
    await says(fill(S.pit_upright, { size: "0.75", built: "1.00" }));
  });

  it("keeps an onlooker in the painter's place there as the painter's eye rises", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    setSlider(M.play.eye_m, "1.8");
    await waitFor(() => expect(sliderText(M.play.viewer_m)).toMatch(/^1\.80/));
    await says(fill(S.pit_same, { built: "1.00" }));
  });

  it("makes a block of at most a metre, with its own figures, and shows the true one", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    setSlider(M.play.depth, "3");
    expect(screen.queryByText(M.play.far_pit)).not.toBeInTheDocument();
    await says(`${fill(S.pit_same, { built: "3.00" })} ${S.floor_hidden}`);
    choose(M.play.block);
    await says(fill(S.block_same, { built: "1.00" }));
    expect(screen.getByText(M.play.front)).toBeInTheDocument();
    expect(screen.queryByText(M.play.limit)).not.toBeInTheDocument();
    expect(screen.getByText(M.drawing.block_painted)).toBeInTheDocument();
    choose(M.play.real);
    expect(await screen.findByText(M.drawing.block_real)).toBeInTheDocument();
  });

  it("walks aside by itself once started", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    const before = sliderText(M.play.aside_m);
    press("Start");
    await waitFor(() => expect(sliderText(M.play.aside_m)).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("sets up the check cases, the step aside among them", async () => {
    renderWithProviders(<StreetpaintingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.block_same, { built: "1.00" }));
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.pit_leans, { lean: "26.6", size: "1.00" }));
  });

  it("previews the painting, no controls", async () => {
    renderWithProviders(<StreetpaintingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
