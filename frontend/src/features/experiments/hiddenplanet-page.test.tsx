/**
 * The page of the planet in its star's glare, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the start drowned in the glare; the disc, which alone
 * does not do; an even wave, which brings the planet out; the wave a little less even; the disc over the planet and the blob
 * over it; the young giant in the infrared; a check case's "Set it up"; and the preview.
 *
 * jsdom has no canvas to paint on, so the telescope's picture is only looked for; its light is held to the engine in
 * `simulate.test.ts`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HiddenplanetPage, HiddenplanetPreview } from "./hiddenplanet-page";
import { useTried } from "./tried";

const K = E.hiddenplanet;
const S = K.play.status;
/** Hard spaces as plain ones: the texts have the first, a reader sees no difference. */
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text));
/** The play's line under the sliders, among the page's other live regions. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent))
    .join("\n");
const sky = () => screen.findByRole("img", { name: K.view_sky });
const cover = () => act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(K.play.disc) })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A slider on a logarithmic track is set through its number field, whose name carries the unit. */
const type = (name: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the planet in its star's glare", () => {
  it("draws the sky and the colours, every equation explained, the start drowned in the glare", async () => {
    const { container } = renderWithProviders(<HiddenplanetPage />);
    await sky();
    expect(screen.getByRole("img", { name: K.view_colour })).toBeInTheDocument();
    expect(screen.getByLabelText(K.view_trick)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.glare, { times: "3,100" }));
    expect(plain(container.textContent)).toContain(fill(K.play.photons, { times: "720 million" }));
  });

  it("needs more than the disc: the planet comes out once the wave is even", async () => {
    renderWithProviders(<HiddenplanetPage />);
    await sky();
    cover();
    expect(status()).toContain(fill(S.ripple, { times: "1,800" }));
    type(K.play.rough, "nm", "0.05");
    expect(status()).toContain(fill(S.near, { times: "5.7" }));
    type(K.play.rough, "nm", "0.03");
    expect(status()).toContain(fill(S.seen, { times: "15" }));
  });

  it("covers the planet too with a small telescope, and without the disc melts it into the star", async () => {
    renderWithProviders(<HiddenplanetPage />);
    await sky();
    choose(K.play.planets.earth);
    type(K.play.telescope, "m", "2");
    cover();
    expect(status()).toContain(fill(S.covered, { widths: "1.91" }));
    cover();
    type(K.play.telescope, "m", "1");
    expect(status()).toContain(fill(S.merged, { widths: "0.95" }));
  });

  it("shows the young giant in the infrared behind the disc", async () => {
    const { container } = renderWithProviders(<HiddenplanetPage />);
    await sky();
    choose(K.play.planets.young);
    expect(sliderText(K.play.distance)).toMatch(/^133/);
    cover();
    expect(status()).toContain(fill(S.seen, { times: "47" }));
    expect(plain(container.textContent)).toContain(fill(K.play.photons, { times: "93 thousand" }));
  });

  it("sets up a check case's sky", async () => {
    renderWithProviders(<HiddenplanetPage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(K.play.telescope)).toMatch(/^40/));
    expect(sliderText(K.play.wave)).toMatch(/^10/);
    expect(status()).toContain(S.covered.split("{{widths}}")[0]);
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<HiddenplanetPreview />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
