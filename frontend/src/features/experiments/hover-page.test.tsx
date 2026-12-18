/**
 * Floating on air against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the puck floating 0.220 mm on the table at
 * 150 Pa, its glide held back and every equation explained; the coin lying on
 * the table and floating once the box has 2000 Pa; the paper's 2.994 mm; the
 * answer asked for, 47.5 m against 17.0 cm; the check cases' "Set it up"; the
 * preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HoverPage, HoverPreview } from "./hover-page";
import { useTried } from "./tried";

const H = E.hover;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{{${key}}}`).join(value), text);
/** The play's line under the sliders: whether the disc floats. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" Pa"))?.textContent;
const lanes = () => screen.findByRole("img", { name: H.view_lane });
const pick = (name: string) => {
  const discs = screen.getByRole("group", { name: H.play.object });
  act(() => fireEvent.click(within(discs).getByRole("button", { name })));
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("floating on air", () => {
  it("floats the puck 0.220 mm on 150 Pa, its glide held back, every equation explained", async () => {
    renderWithProviders(<HoverPage />);
    await lanes();
    expect(screen.getByRole("img", { name: H.view_side })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: H.view_trick })).toBeInTheDocument();
    expect(
      screen.getByText(fill(H.play.status.floats, { gap: "0.220", need: "52.0", supply: "150" })),
    ).toBeInTheDocument();
    expect(sliderText(H.play.diameter)).toMatch(/^6\.0\b/);
    expect(sliderText(H.play.mass)).toMatch(/^15\.0\b/);
    expect(sliderText(H.play.supply)).toMatch(/^150\b/);
    expect(sliderText(H.play.speed_push)).toMatch(/^1\.00\b/);
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    expect(screen.queryByText(H.figures.glide)).not.toBeInTheDocument();
    // Six in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(H.model.gap_numbers)).toBeInTheDocument();
    expect(screen.getByText(H.sweet.numbers)).toBeInTheDocument();
  });

  it("lays the coin on the table at 150 Pa and floats it 0.159 mm at the box's 2000 Pa", async () => {
    renderWithProviders(<HoverPage />);
    await lanes();
    pick(H.play.objects.coin);
    expect(await screen.findByText(fill(H.play.status.lies, { need: "169", supply: "150" }))).toBeInTheDocument();
    // A logarithmic slider's track is a position, not the value: past its end is its highest.
    setSlider(H.play.supply, "1000000");
    await waitFor(() => expect(status()).toMatch(/^The disc floats 0\.159 mm up: it needs 169 Pa/));
  });

  it("floats the sheet of paper 2.994 mm on less than a pascal", async () => {
    renderWithProviders(<HoverPage />);
    await lanes();
    pick(H.play.objects.paper);
    expect(
      await screen.findByText(fill(H.play.status.floats, { gap: "2.994", need: "0.78", supply: "150" })),
    ).toBeInTheDocument();
    expect(sliderText(H.play.diameter)).toMatch(/^28\.0\b/);
  });

  it("answers when asked: 47.5 m from 1 m/s, against 17.0 cm on the bare table", async () => {
    renderWithProviders(<HoverPage />);
    await lanes();
    showAnswer();
    const values = { push: "1.00", glide: "47.5", slide: "17.0", times: "280", shorter: "20", need: "52.0" };
    expect(await screen.findByText(fill(H.answer.glides, values))).toBeInTheDocument();
    expect(screen.getByText(H.figures.glide)).toBeInTheDocument();
  });

  it("sets up the coin's case and the glide from 3 m/s", async () => {
    renderWithProviders(<HoverPage />);
    await lanes();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(fill(H.play.status.lies, { need: "169", supply: "150" }))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(H.play.speed_push)).toMatch(/^3\.00\b/));
    expect(
      screen.getByText(fill(H.play.status.floats, { gap: "0.220", need: "52.0", supply: "150" })),
    ).toBeInTheDocument();
  });

  it("previews the two lanes, no controls", async () => {
    renderWithProviders(<HoverPreview paused />);
    expect(await lanes()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
