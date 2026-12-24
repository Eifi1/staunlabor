/**
 * The two points' page against the engine's defaults (`src/test/experiments.ts`): the three drawings,
 * every equation explained; one gap at the fingertip and on the calf; the rule's always, sometimes and
 * never; a touch elsewhere; the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GAP_MM, landing } from "./simulate/twopoint";
import { useTried } from "./tried";
import { TwopointPage, TwopointPreview } from "./twopoint-page";

const T = E.twopoint;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
/** A gap in mm as the slider's place: its track is logarithmic. */
const track = (mm: number) => Math.log(mm / GAP_MM[0]) / Math.log(GAP_MM[1] / GAP_MM[0]);
const skin = () => screen.findByRole("img", { name: T.view_skin });
const pick = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: T.play.place }), { target: { value } }));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("two points, one touch", () => {
  it("draws the skin, the places and the two bodies, every equation explained", async () => {
    renderWithProviders(<TwopointPage />);
    expect(await skin()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_places })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: T.view_body })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(`${fill(S.enough, { place: T.places.fingertip, gap: "3.0" })} ${S.always}`);
    expect(screen.getByTestId("here")).toHaveTextContent(T.scene.two);
    // At 3 mm the fingertip alone of the eleven places.
    expect(screen.getByRole("img", { name: T.view_places }).querySelectorAll('[data-felt="true"]')).toHaveLength(1);
    expect(screen.getByText(`${T.body.hands}: 2.5 % → 14 %`)).toBeInTheDocument();
    expect(screen.getByText(`${T.body.face}: 4.5 % → 20 %`)).toBeInTheDocument();
  });

  it("melts the same two points into one on the calf", async () => {
    renderWithProviders(<TwopointPage />);
    await skin();
    pick("calf");
    const close = fill(S.too_close, { place: T.places.calf, gap: "3.0", needed: "37.5" });
    await says(`${close} ${S.never}`);
    expect(screen.getByTestId("here")).toHaveTextContent(T.scene.one);
    expect(screen.getByTestId("calm")).toBeEmptyDOMElement();
    setSlider(T.play.gap, track(40));
    await says(`${fill(S.enough, { place: T.places.calf, gap: "40.0" })} ${S.always}`);
    expect(screen.getByRole("img", { name: T.view_places }).querySelectorAll('[data-felt="true"]')).toHaveLength(11);
  });

  it("feels one or two on the forearm, as the points happen to land", async () => {
    renderWithProviders(<TwopointPage />);
    await skin();
    pick("forearm");
    setSlider(T.play.gap, track(10));
    const close = fill(S.too_close, { place: T.places.forearm, gap: "10.0", needed: "23.5" });
    await says(`${close} ${fill(S.some, { share: "57" })}`);
    // The points stand 1.57 spacings apart: two of the row's numbers apart or only one.
    const half = 10 / 2 / 6.35;
    for (let n = 0; n < 4; n += 1) {
      act(() => fireEvent.click(screen.getByRole("button", { name: T.play.elsewhere })));
      const apart = Math.floor(half - landing(n) + 0.5) - Math.floor(-half - landing(n) + 0.5);
      expect(screen.getByTestId("here")).toHaveTextContent(apart >= 2 ? T.scene.two : T.scene.one);
    }
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TwopointPage />);
    await skin();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(screen.getByRole("combobox", { name: T.play.place })).toHaveValue("forearm"));
    expect(sliderText(T.play.gap)).toMatch(/^10\.0/);
  });

  it("previews the skin, no controls", async () => {
    renderWithProviders(<TwopointPreview paused />);
    expect(await skin()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
