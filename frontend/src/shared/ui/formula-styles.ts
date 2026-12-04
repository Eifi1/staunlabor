/**
 * KaTeX's stylesheet, for the pages that draw formulas with the kit's
 * `@eifi1/ui-kit/math` (0.68), which leaves the styles to the app. Imported by
 * the frames those pages stand in (an exhibit's, a lesson's) and by the two
 * course pages outside one, so it rides in their lazy chunks, not in the first
 * paint's, as it did when the site's own `Tex` imported it.
 */
import "katex/dist/katex.min.css";
