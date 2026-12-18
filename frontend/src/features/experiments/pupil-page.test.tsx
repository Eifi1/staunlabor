/**
 * The pupil's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): both eyes, the pupil's curve and the trick's
 * chart, every equation explained; the start's 5.12 mm and its decades; noon's
 * 2.16 mm and the factor 12.3; the left eye alone, both pupils still alike; an
 * older eye; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PupilPage, PupilPreview } from "./pupil-page";
import { useTried } from "./tried";

const P = E.pupil;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: how wide the pupils are and how the decades divide. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" mm"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the pupil and the light", () => {
  it("draws both eyes, the pupil's curve and the trick, every equation explained", async () => {
    renderWithProviders(<PupilPage />);
    expect(await screen.findByRole("img", { name: P.view_eyes })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_curve })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // 1 cd/m², 30 years, 60°, both eyes: 5.12 mm; four decades above the night, the pupils take 0.34.
    expect(status()).toBe(fill(P.play.status.both, { d: "5.12", light: "4.0", pupil: "0.34", retina: "3.66" }));
    expect(sliderText(P.play.luminance)).toMatch(/^1\.0000\b/);
    expect(screen.getByText(P.model.decades)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    // The trick's gap at noon: the pupil's factor of 12.3.
    expect(screen.getByText(fill(P.trick.gap, { k: "12.3" }))).toBeInTheDocument();
    // Figure 19's line through it, and the most the formula allows at 30.
    expect(screen.getByText(fill(P.trick.line, { s: "0.837" }))).toBeInTheDocument();
    expect(screen.getByText("14.7")).toBeInTheDocument();
  });

  it("at noon narrows both pupils to 2.16 mm, a factor of 12.3 of eight decades", async () => {
    renderWithProviders(<PupilPage />);
    await screen.findByRole("img", { name: P.view_eyes });
    press(P.play.noon);
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.both, { d: "2.16", light: "8.0", pupil: "1.09", retina: "6.91" })),
    );
    // Less light than at night by 12.32, the whole span of 12.3.
    expect(screen.getByText("12.32")).toBeInTheDocument();
    expect(screen.getByText("12.3")).toBeInTheDocument();
    press(P.play.night);
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.both, { d: "7.57", light: "0.0", pupil: "0.00", retina: "0.00" })),
    );
  });

  it("with light in the left eye only keeps both pupils alike, and wider", async () => {
    renderWithProviders(<PupilPage />);
    await screen.findByRole("img", { name: P.view_eyes });
    pick(P.play.eyes_one);
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.one, { d: "6.30", light: "4.0", pupil: "0.17", retina: "3.83" })),
    );
    expect(screen.getByText(P.view.shade)).toBeInTheDocument();
    pick(P.play.eyes_both);
    await waitFor(() => expect(status()).toContain("5.12"));
    expect(screen.queryByText(P.view.shade)).not.toBeInTheDocument();
  });

  it("opens an 80-year-old's pupils less: 3.72 mm", async () => {
    renderWithProviders(<PupilPage />);
    await screen.findByRole("img", { name: P.view_eyes });
    setSlider(P.play.age, "80");
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.both, { d: "3.72", light: "4.0", pupil: "0.25", retina: "3.75" })),
    );
    expect(screen.getByText("5.2")).toBeInTheDocument();
  });

  it("sets up the dazzled eye's case and the span's", async () => {
    renderWithProviders(<PupilPage />);
    await screen.findByRole("img", { name: P.view_eyes });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.one, { d: "2.38", light: "8.0", pupil: "1.01", retina: "6.99" })),
    );
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain("5.92"));
    expect(sliderText(P.play.field)).toMatch(/^10\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.both, { d: "2.16", light: "8.0", pupil: "1.09", retina: "6.91" })),
    );
  });

  it("previews both eyes as the light sweeps, no controls", async () => {
    renderWithProviders(<PupilPreview paused />);
    expect(await screen.findByRole("img", { name: P.view_eyes })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
