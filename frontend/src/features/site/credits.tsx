import { Trans } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";

/** Where the chart palette comes from, and its page. */
export const ANYPLOT_URL = "https://anyplot.ai";
export const ANYPLOT_PALETTE_URL = "https://anyplot.ai/palette";

/**
 * The imprint's credits: the palette every chart is coloured from is
 * anyplot.ai's "Imprint", said with a link to the palette and one to the site
 * — the words in each catalogue's `legal.impressum.credits.body`, where
 * `<palette>` and `<site>` mark the two links. Both open in a new tab and
 * count for the site they name: no `nofollow`, and the kit's `referrer` drops
 * `noreferrer`, so anyplot.ai sees where its visitors came from (Marcel:
 * "Links sind wichtig für Bekanntheit").
 */
export function CreditsText() {
  return (
    <Trans
      i18nKey="legal.impressum.credits.body"
      // Each link's words are the catalogue's, put in by Trans: the null
      // only stands in for TextLink's required children.
      components={{
        palette: (
          <TextLink href={ANYPLOT_PALETTE_URL} external referrer>
            {null}
          </TextLink>
        ),
        site: (
          <TextLink href={ANYPLOT_URL} external referrer>
            {null}
          </TextLink>
        ),
      }}
    />
  );
}
