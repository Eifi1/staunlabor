/**
 * The page of what an ordinary light microscope does not see against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; one spot at a virus's width, a dent, two spots; oil, water and air; the buttons; the check cases'
 * "Set it up"; and the preview. The pictures themselves are canvases, which jsdom does not paint.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MicroscopelimitPage, MicroscopelimitPreview } from "./microscopelimit-page";

const X = E.microscopelimit;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const picture = () => screen.findByRole("img", { name: X.view_picture });
const lens = () => screen.getByRole("img", { name: X.view_lens });
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};

beforeEach(() => {
  mockExperiments();
});

describe("what an ordinary light microscope does not see", () => {
  it("draws the picture, the lens and the enlargements, every equation explained, and starts with one spot", async () => {
    renderWithProviders(<MicroscopelimitPage />);
    await picture();
    expect(lens()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_enlarged })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.one, { apart: "120", first: "187" }));
  });

  it("says one spot, a dent and two spots as the points go apart", async () => {
    renderWithProviders(<MicroscopelimitPage />);
    await picture();
    type(X.play.apart_nm, "nm", "187");
    expect(status()).toContain(fill(S.dent, { apart: "187", dent: "< 0.1", two: "240" }));
    type(X.play.apart_nm, "nm", "239");
    expect(status()).toContain(S.dent.split("{{dent}}")[1].split("{{two}}")[0]);
    press(X.play.set_two);
    expect(sliderText(X.play.apart_nm)).toMatch(/^240/);
    expect(status()).toContain(S.two.split("{{dent}}")[1]);
    press(X.play.set_virus);
    expect(status()).toContain(fill(S.one, { apart: "120", first: "187" }));
  });

  it("needs more room between the points in water and in air, where the glass throws slanted light back", async () => {
    renderWithProviders(<MicroscopelimitPage />);
    await picture();
    expect(lens().querySelector("polyline")).toBeNull();
    pick(X.play.media.water);
    expect(status()).toContain(fill(S.one, { apart: "120", first: "212" }));
    pick(X.play.media.air);
    expect(status()).toContain(fill(S.one, { apart: "120", first: "282" }));
    expect(lens().querySelector("polyline")).not.toBeNull();
    expect(lens().textContent).toContain(fill(X.lens.theta, { deg: "37.6" }));
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<MicroscopelimitPage />);
    await picture();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.one, { apart: "186", first: "187" }));
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: X.play.media.air })).toBeChecked();
    expect(lens().textContent).toContain(fill(X.lens.theta, { deg: "34.9" }));
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.light_nm)).toMatch(/^500/);
  });

  it("previews the picture, no controls", async () => {
    renderWithProviders(<MicroscopelimitPreview paused />);
    expect(await picture()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
