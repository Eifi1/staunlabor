/**
 * The page of music as a groove against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the bass that fills a side without the recording curve; the high tone at the
 * label the needle cuts short, and follows when it is quieter; opposed basses that shut the groove; a wave too fine for
 * the lens; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VinylPage, VinylPreview } from "./vinyl-page";

const X = E.vinyl;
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
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const lens = () => screen.findByRole("img", { name: X.view_lens });

beforeEach(() => {
  mockExperiments();
});

describe("music as a groove", () => {
  it("draws the lens, the cut, the chart and the trick, every equation explained, and the needle follows", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    for (const name of [X.view_section, X.view_chart, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(S.clean);
  });

  it("fills a side with a bass note in five minutes without the recording curve", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    press(X.play.low);
    expect(sliderText(X.play.freq)).toMatch(/^50\b/);
    expect(status()).not.toContain(S.full.split("{{min}}")[0]);
    choose(X.play.curve_off);
    expect(status()).toContain(fill(S.full, { min: "4.9" }));
  });

  it("cuts a high tone short at the label, and follows it when it is quieter", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    press(X.play.high);
    expect(status()).toContain(fill(S.cuts, { share: "36.2" }));
    typeIn(`${X.play.level} (dB)`, "-20");
    expect(status()).toContain(S.tight);
    typeIn(`${X.play.level} (dB)`, "-30");
    expect(status()).toContain(S.clean);
  });

  it("shuts the groove under opposed basses and narrows it a little higher up", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    choose(X.play.sides_opposed);
    typeIn(`${X.play.freq} (Hz)`, "100");
    expect(status()).toContain(fill(S.narrow, { um: "6" }));
    typeIn(`${X.play.freq} (Hz)`, "50");
    expect(status()).toContain(S.shut);
    choose(X.play.sides_same);
    expect(status()).toContain(S.clean);
  });

  it("says when a wave is too fine for the lens", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    typeIn(`${X.play.freq} (Hz)`, "20000");
    expect(screen.queryByText(X.play.too_fine)).not.toBeInTheDocument();
    choose("5 mm");
    expect(screen.getByText(X.play.too_fine)).toBeInTheDocument();
  });

  it("sets up the highest tone at the innermost groove", async () => {
    renderWithProviders(<VinylPage />);
    await lens();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.radius)).toMatch(/^60\.3\b/);
    expect(sliderText(X.play.freq)).toMatch(/^7.?841\b/);
  });

  it("previews the gliding tone, no controls", async () => {
    renderWithProviders(<VinylPreview paused />);
    expect(await lens()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
