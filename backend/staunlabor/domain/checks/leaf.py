"""How much light a leaf needs, checked: how soon the sun's leaf and the shade's come near their
most, against tobacco measured in Kunming; the light with which a day comes out even, against the
curve worked by halving (derived); an office's light over a working day, against a study of house
plants; daylight's photons in a thousand lux, against Wikipedia; and what the last photons of green
light bring, against lettuce measured in Georgia.

Read on 2026-12-24: W. Huang, S.-B. Zhang and H. Hu (2014); S. Sugano, M. Ishii and S. Tanabe
(2024); J. Liu and M. W. van Iersel (2021); M. Durand and others (2022), for the curve;
Wikipedia's "Compensation point", "PI curve", "Photosynthetically active radiation",
"Photosynthesis" and "Lux". Not read: the measurements on the weeping fig, a house plant, grown in
sun and in shade (J. Amer. Soc. Hort. Sci. 107, 1982), whose publisher's site turned the request
away; the house plants' own break-even light (Sugano's supplement, table S6), which could not be
fetched; McCree 1971 and Terashima 2009, known here through Liu and van Iersel.

Huang's table gives the light at which a leaf reaches 95 % of its most. The curve does not use it.
Which most is meant is not said; 95 % of the rate reported at 2000 µmol/(m²·s) is taken here.
Liu and van Iersel's results print the highest rates as 20.0, 18.9 and 17.0 for green, red and blue,
their discussion as 22.9, 21.8 and 19.3. Only the first set gives the yields they report at
1300 µmol/(m²·s), so the page takes it.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import photosynthesis_light as engine

_HUANG = (
    "W. Huang, S.-B. Zhang, H. Hu, “Sun leaves up-regulate the photorespiratory pathway to maintain a high rate of "
    "CO₂ assimilation in tobacco”, Frontiers in Plant Science 5, 688 (2014), "
)
_HUANG_URL = "https://doi.org/10.3389/fpls.2014.00688"
_SUGANO = (
    "S. Sugano, M. Ishii, S. Tanabe, “Adaptation of indoor ornamental plants to various lighting levels in growth "
    "chambers simulating workplace environments”, Scientific Reports 14, 17424 (2024), "
)
_SUGANO_URL = "https://doi.org/10.1038/s41598-024-67877-y"
_LIU = (
    "J. Liu, M. W. van Iersel, “Photosynthetic Physiology of Blue, Green, and Red Light: Light Intensity Effects and "
    "Underlying Mechanisms”, Frontiers in Plant Science 12, 619987 (2021), "
)
_LIU_URL = "https://doi.org/10.3389/fpls.2021.619987"

_TABLE = Source(
    cite=_HUANG + "table 1 (sun leaves, then shade leaves)",
    url=_HUANG_URL,
    quote="LSP (μmol photons m-2 s-1) 1164 ± 48.9, 797 ± 18.5 … LCP (μmol photons m-2 s-1) 32 ± 2.8, 20 ± 3.6 … "
    "Apparent quantum efficiency 0.0685 ± 0.003, 0.046 ± 0.003 … Saturating photosynthetic rate (μmol CO2 m-2 s-1) "
    "23.8 ± 0.5, 13.6 ± 0.8 … The light saturation point (LSP) is the PPFD at which the An is 95% of the maximum, "
    "and the light compensation point (LCP) is the PPFD under which the net photosynthetic rate is 0.",
)
_STRONG = Source(
    cite=_HUANG + "Results",
    url=_HUANG_URL,
    quote="Under strong illumination, i.e., 2000 μmol photons m-2 s-1, photosynthetic rate was 21.8 and 13.1 μmol "
    "CO2 m-2 s-1 in sun and shade leaves, respectively.",
)
_CURVE = Source(
    cite=_SUGANO + "eq. (2)",
    url=_SUGANO_URL,
    quote="Pn(I)=αI+Pmax-αI+Pmax2-4θαIPmax2θ-Rd where Pn (I) is the net photosynthetic rate, I is the PPFD, θ is the "
    "curve curvature, and α is the gradient of the plant photosynthesis to the light response curve in the case of "
    "I = 0, that is the initial gradient of the light response curve.",
)
_EVEN = Source(
    cite="Wikipedia, “Compensation point”",
    url="https://en.wikipedia.org/wiki/Compensation_point",
    quote="The light compensation point (Ic) is the light intensity on the light curve where the rate of "
    "photosynthesis exactly matches the rate of cellular respiration. … Respiration is relatively constant with "
    "regard to light, whereas photosynthesis depends on the intensity of sunlight.",
)
_OFFICE = Source(
    cite=_SUGANO + "Discussion",
    url=_SUGANO_URL,
    quote="This study revealed that all three plant species sustained growth throughout a 191-day experiment under a "
    "condition of 6.8 µmol m−2 s−1 for 9 h per day (Case1, DLI = 0.22 mol m−2 day−1).",
)
_INTEGRAL = Source(
    cite=_SUGANO + "eq. (1)",
    url=_SUGANO_URL,
    quote="DLI=PPFD×3600×τ106 where DLI is the daily light integral (mol m−2 day−1), PPFD is the photosynthetic "
    "photon flux density (µmol m−2 s−1), and τ is the duration of light exposure per day (h).",
)
_DAYLIGHT = Source(
    cite="Wikipedia, “Photosynthetically active radiation”",
    url="https://en.wikipedia.org/wiki/Photosynthetically_active_radiation",
    quote="For example, a light source of 1000 lm at a color temperature of 5800 K would emit approximately "
    "1000/265 = 3.8 W of PAR, which is equivalent to 3.8 × 4.56 = 17.3 μmol/s.",
)
_LAST = Source(
    cite=_LIU + "Results",
    url=_LIU_URL,
    quote="For instance, at a PPFD of 1,300 μmol⋅m–2⋅s–1, the differential QY with 100G was 1.09 mmol⋅mol–1, while "
    "those with 100B and 100R were 0.64 mmol⋅mol–1 and 0.46 mmol⋅mol–1, respectively",
)
_FITTED = Source(
    cite=_LIU + "Results",
    url=_LIU_URL,
    quote="The QYm,inc of lettuce plants was 22 and 27% higher under red light (74.3 mmol⋅mol–1) than under either "
    "100G (60.8 mmol⋅mol–1) or 100B (58.4 mmol⋅mol–1), respectively … 100G resulted in the highest Ag,max "
    "(20.0 μmol⋅m–2⋅s–1), followed by red (18.9 μmol⋅m–2⋅s–1), and blue light (17.0 μmol⋅m–2⋅s–1)",
)


def _root(rising: Callable[[float], float], high: float) -> float:
    """Where ``rising`` crosses naught between 0 and ``high``, by halving."""
    low = 0.0
    for _ in range(100):
        mid = (low + high) / 2
        if rising(mid) < 0:
            low = mid
        else:
            high = mid
    return high


def _even_day(hours: float) -> float:
    """The shade leaf's light for an even day from the source's numbers: first the breathing that
    puts naught at 20 µmol/(m²·s), then the light whose making pays for 24 hours of it."""

    def made(light: float, burnt: float) -> float:
        first, most = 0.046 * light, 13.6 + burnt
        return (first + most - math.sqrt((first + most) ** 2 - 4 * 0.8 * first * most)) / (2 * 0.8)

    burnt = _root(lambda r: r - made(20.0, r), 5.0)
    return _root(lambda light: made(light, burnt) * hours - burnt * 24, 2000.0)


def _setting(kind: str, light_umol: float, hours: float) -> dict[str, float | str]:
    """What "Set it up" sets on the page."""
    return {"kind": kind, "light_umol": light_umol, "hours": hours}


CASES: tuple[Case, ...] = (
    Case(
        key="sun_bends",
        unit="µmol/(m²·s)",
        # 95 % of the 21.8 measured at 2000: 20.71, reached at 1164.
        expected=lambda: 0.95 * 21.8,
        measured=lambda: engine.figures(engine.Setup("sun", 1164.0)).net,
        # The measured 23.8 itself is known to 0.5, 2 %; the curve's shape is a fit.
        tolerance=0.03,
        sources=(_TABLE, _STRONG, _CURVE),
        setting=_setting("sun", 1164.0, 12.0),
    ),
    Case(
        key="shade_bends",
        unit="µmol/(m²·s)",
        # 95 % of 13.1: 12.45, reached at 797.
        expected=lambda: 0.95 * 13.1,
        measured=lambda: engine.figures(engine.Setup("shade", 797.0)).net,
        # The same 3 %, though 13.6 is known to 0.8 only.
        tolerance=0.03,
        sources=(_TABLE, _STRONG, _CURVE),
        setting=_setting("shade", 797.0, 12.0),
    ),
    Case(
        key="even_day",
        unit="µmol/(m²·s)",
        # Twelve hours must pay for twenty-four: twice the breathing, 1.816, at 40.6.
        expected=lambda: _even_day(12.0),
        measured=lambda: engine.figures(engine.Setup("shade", 50.0, 12.0)).need_umol or 0.0,
        # Halving against a closed form.
        tolerance=1e-9,
        sources=(_TABLE, _CURVE, _EVEN),
        derived=True,
        setting=_setting("shade", 50.0, 12.0),
    ),
    Case(
        key="office",
        unit="mol/m²",
        # 6.8 · 3600 · 9 / 10⁶ = 0.2203; the source rounds to 0.22.
        expected=lambda: 0.22,
        measured=lambda: engine.figures(engine.Setup("shade", 6.8, 9.0)).photons_mol,
        # Two digits of the source: 0.005/0.22.
        tolerance=0.022,
        sources=(_OFFICE, _INTEGRAL),
        setting=_setting("shade", 6.8, 9.0),
    ),
    Case(
        key="daylight",
        unit="lx",
        # 17.3 µmol for 1000 lm: the lux meter shows 1000 on a square metre.
        expected=lambda: 1000.0,
        measured=lambda: engine.figures(engine.Setup("sun", 17.3)).lux,
        # The source rounds 1000/265 to 3.8 on the way: 0.7 %.
        tolerance=0.01,
        sources=(_DAYLIGHT,),
        setting=_setting("sun", 17.3, 12.0),
    ),
    Case(
        key="last_green",
        unit="",
        # A thousand more green photons at 1300 µmol/(m²·s): 1.09 molecules.
        expected=lambda: 1.09,
        measured=lambda: engine.extra("green", 1300.0),
        # The source averages nine leaves' curves, the page takes the curve of the averages.
        tolerance=0.08,
        sources=(_LAST, _FITTED),
        setting=_setting("sun", 1300.0, 12.0),
    ),
)
