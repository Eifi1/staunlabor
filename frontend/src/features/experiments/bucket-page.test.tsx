/**
 * The bucket radio's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the level chart and the
 * trick's chart, every equation explained; the pin alone at −17.7 dB at the
 * start, and no vessel's figure before one is set on; the bucket set on, 60.3 dB
 * and 78.0 dB louder, and taken off again; the jar chosen, set on with its
 * sizes; the lid; two check cases set up; the sound off; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BucketPage, BucketPreview } from "./bucket-page";
import { useTried } from "./tried";

const B = E.bucket;
/** The play's line under the controls: the pin alone, or the vessel and its gain. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes(" dB"))?.textContent ?? "";
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** A template with its placeholders filled. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** A level as the page writes it, with the site's minus. */
const db = (value: number) => formatNumber(value, 1, "en");
const scene = () => screen.findByRole("img", { name: B.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the bucket radio", () => {
  it("draws the scene and both charts, every equation explained, the pin alone at the start", async () => {
    renderWithProviders(<BucketPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(B.play.status.alone, { hz: "440", pin: db(-17.7) }));
    expect(screen.getByText(B.model.level_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
    // The answer comes with the vessel: none of its figures before.
    expect(screen.queryByText("78.0")).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("sets the bucket on, 60.3 dB and 78.0 dB louder, and takes it off again", async () => {
    renderWithProviders(<BucketPage />);
    await scene();
    press(B.play.put_on);
    const on = fill(B.play.status.on, { vessel: "60.3", pin: db(-17.7), gain: "78.0" });
    await waitFor(() => expect(status()).toBe(on));
    press(B.play.take_off);
    await waitFor(() => expect(status()).toBe(fill(B.play.status.alone, { hz: "440", pin: db(-17.7) })));
  });

  it("sets the jar on with its sizes, and with its lid on it is quieter at 440 Hz", async () => {
    renderWithProviders(<BucketPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: B.play.vessels.jar })));
    await waitFor(() => expect(sliderText(B.play.across)).toMatch(/^8\.0\b/));
    expect(sliderText(B.play.depth)).toMatch(/^12\.0\b/);
    await waitFor(() =>
      expect(status()).toContain(fill(B.play.status.on, { vessel: "36.0", pin: db(-17.7), gain: "53.7" })),
    );
    act(() => fireEvent.click(screen.getByRole("radio", { name: B.play.lid })));
    await waitFor(() =>
      expect(status()).toBe(fill(B.play.status.on, { vessel: "39.3", pin: db(-17.7), gain: "57.0" })),
    );
  });

  it("sets up the open bucket at 100 Hz and the pin alone", async () => {
    renderWithProviders(<BucketPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toBe(fill(B.play.status.on, { vessel: "36.8", pin: db(-30.6), gain: "67.4" })),
    );
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(fill(B.play.status.alone, { hz: "440", pin: db(-17.7) })));
  });

  it("previews the pin and the bucket, no controls", async () => {
    renderWithProviders(<BucketPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
