/**
 * The page of the triangle nobody drew against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the discs turned until nothing joins their edges;
 * the wedge too wide; the guide lines and their curve; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IllusorytrianglePage, IllusorytrianglePreview } from "./illusorytriangle-page";

const X = E.illusorytriangle;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("the triangle nobody drew", () => {
  it("draws the discs, one side and the leeway, every equation explained", async () => {
    renderWithProviders(<IllusorytrianglePage />);
    const view = await scene();
    expect(view.querySelectorAll("path")).toHaveLength(3);
    expect(view.querySelectorAll("line, polyline")).toHaveLength(0);
    expect(screen.getByRole("img", { name: X.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_leeway })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.joins, { support: "60" }));
    expect(screen.getByText(fill(X.strip.added, { share: "40" }))).toBeInTheDocument();
  });

  it("joins the edges a little out of line, and no longer when the discs are turned further or away", async () => {
    renderWithProviders(<IllusorytrianglePage />);
    await scene();
    setSlider(X.play.turn_deg, 1.5);
    expect(status()).toContain(fill(S.close, { miss: "12.0", most: "15" }));
    setSlider(X.play.turn_deg, 5);
    expect(status()).toContain(fill(S.apart, { miss: "39.9", most: "15" }));
    expect(screen.getByText(X.strip.none)).toBeInTheDocument();
    press(X.play.away);
    expect(sliderText(X.play.turn_deg)).toMatch(/^180/);
    expect(status()).toContain(S.away);
    press(X.play.aligned);
    expect(status()).toContain(fill(S.joins, { support: "60" }));
  });

  it("bends the sides with a wide wedge, up to 90 degrees", async () => {
    renderWithProviders(<IllusorytrianglePage />);
    await scene();
    press(X.play.opened);
    expect(status()).toContain(fill(S.bent, { bend: "40", support: "57" }));
    setSlider(X.play.notch_deg, 160);
    expect(status()).toContain(fill(S.sharp, { bend: "100" }));
  });

  it("shows the guide lines when asked, with a curve only where one fits", async () => {
    renderWithProviders(<IllusorytrianglePage />);
    const view = await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: X.play.lines })));
    expect(view.querySelectorAll("line")).toHaveLength(6);
    expect(view.querySelectorAll("polyline")).toHaveLength(3);
    expect(screen.getByText(X.play.caption_lines)).toBeInTheDocument();
    press(X.play.twisted);
    expect(view.querySelectorAll("polyline")).toHaveLength(0);
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<IllusorytrianglePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.side_cm)).toMatch(/^7\.0/);
    expect(status()).toContain(fill(S.joins, { support: "20" }));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(fill(S.bent, { bend: "90", support: "48" }));
  });

  it("previews the three discs alone, no controls", async () => {
    renderWithProviders(<IllusorytrianglePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
