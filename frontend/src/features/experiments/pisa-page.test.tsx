/**
 * The leaning tower's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the tower of 1990, the one turned back, the one built five metres higher that
 * falls and the one on stiffer ground; the lean at which the north edge lifts; the check cases' "Set it up"; and the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PisaPage, PisaPreview } from "./pisa-page";

const P = E.pisa;
const S = P.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: P.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the tower that does not fall", () => {
  it("draws the tower, its lean over its height and its history, every equation explained", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_history })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(fill(S.leaning, { deg: "5.5" }));
  });

  it("turns back by half a degree with the soil taken out", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    press(P.play.year_2001);
    expect(status()).toContain(fill(S.leaning, { deg: "5.0" }));
  });

  it("falls five metres higher, long before its centre is over the edge", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    press(P.play.higher);
    expect(status()).toContain(fill(S.ground, { edge: "21.8" }));
    press(P.play.year_1990);
    expect(status()).toContain(fill(S.leaning, { deg: "5.5" }));
  });

  it("leans a degree on ground twice as stiff", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    press(P.play.stiffer);
    expect(status()).toContain(fill(S.leaning, { deg: "1.1" }));
  });

  it("says when the north edge would lift, and when the tower stands upright", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    setSlider(P.play.height, 60);
    expect(status()).toContain(fill(S.lifted, { deg: "10.0" }));
    setSlider(P.play.flaw, 0);
    expect(status()).toContain(S.upright);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<PisaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.play.height)).toMatch(/^50/);
    expect(status()).toContain(fill(S.leaning, { deg: "2.9" }));
  });

  it("previews the tower, no controls", async () => {
    renderWithProviders(<PisaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
