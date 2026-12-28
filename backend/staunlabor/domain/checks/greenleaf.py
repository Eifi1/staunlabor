"""Why leaves are green, checked: how much of the green and of the red light an ordinary leaf keeps, as I. Terashima of the University
of Tokyo gives it; a thick, dark leaf's green; an autumn leaf without its chlorophyll as M. N. Merzlyak and others measured
it; the photons in a joule of sunlight; and, derived, what the same pigments would keep of green light that crosses them once.

The leaf model's own table of pigments is fitted to measured leaves, so the first four cases say that the page has put it
together rightly and that it agrees with leaves others measured, within the rough numbers those sources give.

No time loop: the page draws the browser port (``simulate/greenleaf.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' numbers and formulas worked by hand, never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import leaf_colour as engine

_TOKYO = Source(
    cite="I. Terashima, “Why are leaves green?”, The University of Tokyo, UTokyo Focus, 17 March 2023",
    url="https://www.u-tokyo.ac.jp/focus/en/features/z1304_00243.html",
    quote="An ordinary leaf absorbs around 90% of red and blue light, and around 70–80% of green light.",
)
_LEAF = Source(
    cite="N. Vilfan and others, New Phytologist 223, 487 (2019), table 1, “List of parameters for the SCOPE leaf models”",
    url="https://doi.org/10.1111/nph.15782",
    quote="C ab Chlorophyll a + b content 0–100 40 μg cm −2 … C car Total carotenoid content 0–30 10 μg cm −2 … "
    "C dm Dry matter content 0–0.5 0.012 g cm −2 … N Leaf mesophyll structure parameter 1–4 1.4",
)
_THICK = Source(
    cite="O. S. Ptushenko, V. V. Ptushenko, A. E. Solovchenko, “Spectrum of Light as a Determinant of Plant Functioning”, "
    "Life 10, 25 (2020)",
    url="https://doi.org/10.3390/life10030025",
    quote="However, a high (more than a half of incident light, up to 80%-90% in thick leaves) absorption of light in the "
    "green region of the spectrum by an intact leaf was demonstrated quite early",
)
_AUTUMN = Source(
    cite="M. N. Merzlyak and others, “Light absorption by anthocyanins in juvenile, stressed, and senescing leaves”, "
    "Journal of Experimental Botany 59, 3903 (2008)",
    url="https://doi.org/10.1093/jxb/ern230",
    quote="At the advanced stages of Chl degradation, leaves with low AnC (see curve 1) were pale-yellow in appearance … "
    "In these leaves, absorptance at 550 nm was as high as 15%.",
)
_LIGHT = Source(
    cite="Wikipedia, “Photosynthetically active radiation”, the table of light sources and the text under it",
    url="https://en.wikipedia.org/wiki/Photosynthetically_active_radiation",
    quote="5800 (daylight) || 265 || 4.56 … a light source of 1000 lm at a color temperature of 5800 K would emit "
    "approximately 1000/265 = 3.8 W of PAR, which is equivalent to 3.8 × 4.56 = 17.3 μmol/s.",
)
_BEER = Source(
    cite="S. Jacquemoud, S. L. Ustin, “Modeling leaf optical properties”, photobiology.info, §Plate Models",
    url="https://photobiology.info/Jacq_Ustin.html",
    quote="is related to the absorption coefficient of the plate, k, through Beer's law.",
)
_TABLE = Source(
    cite="The table of J.-B. Féret and others (2017), PROSPECT-D, in J. Gómez-Dans's Python package prosail, its row at 550 nm",
    url="https://github.com/jgomezdans/prosail/blob/master/prosail/prospect_d_spectra.txt",
    quote="[3] = specific absorption coefficient of chlorophyll (a+b) (cm2.microg-1) … "
    "[4] = specific absorption coefficient of carotenoids (cm2.microg-1) … "
    "[8] = specific absorption coefficient of dry matter (cm2.g-1)",
)


def _setting(chlorophyll: float, carotenoids: float) -> dict[str, float | str]:
    return {"chlorophyll": chlorophyll, "carotenoids": carotenoids}


def _at(chlorophyll: float, carotenoids: float) -> engine.GreenleafFigures:
    return engine.figures(engine.Setup(chlorophyll, carotenoids))


CASES: tuple[Case, ...] = (
    Case(
        key="green",
        unit="%",
        expected=lambda: 75.0,
        measured=lambda: 100 * _at(40.0, 10.0).green.kept,
        # "Around 70–80 %": five points either way of 75.
        tolerance=5 / 75,
        sources=(_TOKYO, _LEAF),
        setting=_setting(40.0, 10.0),
    ),
    Case(
        key="red",
        unit="%",
        expected=lambda: 90.0,
        measured=lambda: 100 * _at(40.0, 10.0).red.kept,
        # "Around 90 %".
        tolerance=5 / 90,
        sources=(_TOKYO, _LEAF),
        setting=_setting(40.0, 10.0),
    ),
    Case(
        key="thick",
        unit="%",
        expected=lambda: 85.0,
        measured=lambda: 100 * _at(80.0, 20.0).green.kept,
        # "80%-90% in thick leaves"; twice the usual leaf's pigments is the page's choice for one.
        tolerance=5 / 85,
        sources=(_THICK,),
        setting=_setting(80.0, 20.0),
    ),
    Case(
        key="autumn",
        unit="%",
        expected=lambda: 15.0,
        measured=lambda: 100 * _at(0.0, 2.0).middle_kept,
        # One leaf's number, read "as high as"; 2 µg/cm² are the 3.7 nmol/cm² of the paper's red leaves of that creeper.
        tolerance=0.1,
        sources=(_AUTUMN,),
        setting=_setting(0.0, 2.0),
    ),
    Case(
        key="photons",
        unit="µmol/J",
        expected=lambda: 4.56,
        measured=engine.photons_per_joule,
        # The table prints two decimals.
        tolerance=2e-3,
        sources=(_LIGHT,),
        setting=_setting(40.0, 10.0),
    ),
    Case(
        key="once",
        unit="%",
        # 40 × 0.009309 + 10 × 0.004189 + 0.012 × 2.3 = 0.44185; 1 − e^(−0.44185) = 35.7 %.
        expected=lambda: 100 * (1 - math.exp(-(40 * 0.009309 + 10 * 0.004189 + 0.012 * 2.3))),
        measured=lambda: 100 * _at(40.0, 10.0).middle_straight,
        tolerance=1e-9,
        sources=(_BEER, _TABLE, _LEAF),
        derived=True,
        setting=_setting(40.0, 10.0),
    ),
)
