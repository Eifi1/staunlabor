/**
 * The page of the boat driven by soap against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the boat at rest, under way, coasting and as good as still; no difference, no run; camphor; the width that changes
 * no speed; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoapboatPage, SoapboatPreview } from "./soapboat-page";
import { useTried } from "./tried";

const F = E.soapboat;
const S = F.play.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
// The kit's stat tiles have status regions of their own: the page's line is found among them by its text.
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_dish });

const READY = fill(S.ready, { front: "2.18", back: "1.10" });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the boat driven by soap", () => {
  it("opens with the boat at rest, the drawings there and every equation explained", async () => {
    renderWithProviders(<SoapboatPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_pull, F.view_speed]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(READY);
  });

  it("tells the run at the moments the reader picks", async () => {
    renderWithProviders(<SoapboatPage />);
    await scene();
    setSlider(F.play.at, "2");
    await says(fill(S.going, { at: "2.0", speed: "22.2", front: "1.97", back: "1.10" }));
    setSlider(F.play.at, "12");
    await says(fill(S.coasting, { full: "10.1", speed: "0.7" }));
    setSlider(F.play.at, "40");
    await says(fill(S.stopped, { full: "10.1" }));
  });

  it("does not move where the water pulls alike at both ends", async () => {
    renderWithProviders(<SoapboatPage />);
    await scene();
    setSlider(F.play.drop, "0");
    setSlider(F.play.at, "5");
    await says(S.still);
  });

  it("keeps on with camphor, in a dish that never fills", async () => {
    renderWithProviders(<SoapboatPage />);
    await scene();
    expect(screen.getByTestId("full")).toBeInTheDocument();
    expect(screen.getByText(F.play.last_note_soap)).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: F.play.fuels.camphor })));
    expect(screen.getByRole("slider", { name: F.play.drop })).toHaveValue("1.1");
    expect(screen.queryByTestId("full")).not.toBeInTheDocument();
    expect(screen.getByText(F.play.last_note)).toBeInTheDocument();
    expect(screen.queryByText(F.play.last_note_soap)).not.toBeInTheDocument();
    setSlider(F.play.at, "40");
    await says(fill(S.going, { at: "40.0", speed: "2.9", front: "2.181", back: "2.151" }));
  });

  it("pulls a wider boat harder and no faster", async () => {
    renderWithProviders(<SoapboatPage />);
    await scene();
    setSlider(F.play.width, "5");
    setSlider(F.play.at, "2");
    await says(fill(S.going, { at: "2.0", speed: "22.2", front: "3.28", back: "1.84" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SoapboatPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("slider", { name: F.play.drop })).toHaveValue("46.8");
    expect(screen.getByRole("slider", { name: F.play.draft })).toHaveValue("0.93");
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: F.play.fuels.camphor })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await says(READY);
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<SoapboatPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("boat")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
