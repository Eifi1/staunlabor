/**
 * The page of a telescope as large as the earth against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; one pair's single stripe pattern; the five of
 * 2017 and their ring; what is said of one dish, of the South Pole, of too long a wave and of the two spots; an hour set
 * by hand; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RadiodishPage, RadiodishPreview } from "./radiodish-page";

const X = E.radiodish;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const tick = (name: string) => act(() => fireEvent.click(screen.getByRole("checkbox", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const dishes = () => screen.findByRole("img", { name: X.view_dishes });

beforeEach(() => {
  mockExperiments();
});

describe("a telescope as large as the earth", () => {
  it("draws the dishes, the waves, the sky and the trick, every equation explained, from one stripe pattern", async () => {
    renderWithProviders(<RadiodishPage />);
    await dishes();
    for (const name of [X.view_waves, X.view_sky, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(S.one);
  });

  it("shows the ring with the five of 2017, raw and cleaned, and loses it with a long wave", async () => {
    renderWithProviders(<RadiodishPage />);
    await dishes();
    press(X.play.five);
    expect(sliderText(X.play.hours)).toMatch(/^12\b/);
    expect(status()).toContain(fill(S.ring, { n: "250" }));
    choose(X.play.clean_on);
    expect(status()).toContain(fill(S.ring, { n: "250" }));
    typeIn(`${X.play.wave} (mm)`, "3.5");
    expect(status()).toContain(fill(S.coarse, { uas: "66" }));
    press(X.play.two);
    expect(status()).toContain(S.one);
  });

  it("says that one dish measures nothing, and that the South Pole never helps", async () => {
    renderWithProviders(<RadiodishPage />);
    await dishes();
    tick(X.places.spain);
    expect(status()).toContain(S.alone);
    expect(screen.getByText(X.view.empty)).toBeInTheDocument();
    tick(X.places.pole);
    expect(status()).toContain(S.pole);
    expect(status()).toContain(S.blind);
  });

  it("does not claim the ring for two dishes after a whole night, nor for the two spots", async () => {
    renderWithProviders(<RadiodishPage />);
    await dishes();
    typeIn(`${X.play.hours} (h)`, "12");
    expect(status()).toContain(fill(S.not_yet, { n: "26" }));
    choose(X.play.scene_spots);
    expect(status()).toContain(fill(S.spots, { n: "26" }));
  });

  it("sets up five dishes at the hour when all of them see M87", async () => {
    renderWithProviders(<RadiodishPage />);
    await dishes();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.hours)).toMatch(/^5\.50?\b/);
    expect(screen.getByRole("checkbox", { name: X.places.arizona })).toBeChecked();
    expect(status()).toContain(fill(S.ring, { n: "112" }));
  });

  it("previews the five of 2017, no controls", async () => {
    renderWithProviders(<RadiodishPreview paused />);
    expect(await dishes()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
