"""The narrower, the wider, checked: the band behind a slit by the textbook's
formula; slit times sideways momentum, ``h``, read off the wave worked out strip
by strip; the bell of half the middle's height, 0.89 of that; the C70 beam Vienna
measured behind a slit of 70 nm; what falls between the first dark places
(derived); and the narrowest spot by Huygens' sum (derived).

Read on 2026-12-24: Nairz, Arndt and Zeilinger's preprint (arXiv:quant-ph/0105061v1,
whole); Wikipedia's "Uncertainty principle", "Diffraction", "Fraunhofer
diffraction", "Fresnel integral", "Fresnel number" and "Wave packet". Not read: the
published paper (Phys. Rev. A 65, 032109), Heisenberg's and Kennard's of 1927.

The expected values are the sources' formulas and figures worked by hand from the
page's settings; none is the engine's.
"""

from __future__ import annotations

import cmath
import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import slit_uncertainty as engine

_CITE = "O. Nairz, M. Arndt, A. Zeilinger, “Experimental verification of the Heisenberg uncertainty principle for hot "
_CITE += "fullerene molecules” (2001), "
_URL = "https://arxiv.org/abs/quant-ph/0105061"

_BAND = Source(
    cite="Wikipedia, “Fraunhofer diffraction”, §Diffraction by a narrow rectangular slit",
    url="https://en.wikipedia.org/wiki/Fraunhofer_diffraction",
    quote="The size of the central band at a distance z is given by d_f = 2λz/W. For example, when a slit of width "
    "0.5 mm is illuminated by light of wavelength 0.6 μm, and viewed at a distance of 1000 mm, the width of the "
    "central band in the diffraction pattern is 2.4 mm.",
)
_MOST = Source(
    cite="Wikipedia, “Fraunhofer diffraction”, §Diffraction by a narrow rectangular slit",
    url="https://en.wikipedia.org/wiki/Fraunhofer_diffraction",
    quote="Most of the diffracted light falls between the first minima.",
)
_PROFILE = Source(
    cite="Wikipedia, “Diffraction”, §Single-slit diffraction",
    url="https://en.wikipedia.org/wiki/Diffraction",
    quote="I(θ) = I₀ sinc²(dπ/λ sin θ) … where d is the width of the slit and λ is the wavelength of the light.",
)
_HUYGENS = Source(
    cite="Wikipedia, “Diffraction”, §Single-slit diffraction",
    url="https://en.wikipedia.org/wiki/Diffraction",
    quote="Light in the space downstream of the slit is made up of contributions from each of these point sources.",
)
_PRODUCT = Source(
    cite=f"{_CITE}abstract",
    url=_URL,
    quote="We find a good quantitative agreement with the theoretical expectation: ∆x × ∆p = h, where ∆x is the width "
    "of the restricting slit, ∆p is the momentum transfer required to deflect the fullerene to the first interference "
    "minimum and h is Planck’s quantum of action.",
)
_HALF = Source(
    cite=f"{_CITE}page 2",
    url=_URL,
    quote="Practically, this means that we obtain the momentum uncertainty as defined above from the measured FWHM via "
    "∆p = ∆p₁/₂/0.89.",
)
_MEASURED = Source(
    cite=f"{_CITE}page 3",
    url=_URL,
    quote="We see a relatively narrow beam of ∆Xexp = 17 µm for the slit width ∆x = 1.4 µm (fig 2a) and again a strong "
    "growth to ∆Xexp = 43 µm for the slit width ∆x = (0.07 ± 0.03)µm (fig 2b).",
)

_FINE = engine.Setup("electron", 0.6, 1.0)
_VIENNA = engine.Setup("c70", 0.07, 1.33)
_THIN = engine.Setup("light", 100.0, 2.0)
_NARROWEST = engine.Setup("light", 1572.0, 2.0)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"traveller": s.traveller, "slit_um": s.slit_um, "screen_m": s.screen_m}


def _dark() -> float:
    """``a·Δp/h`` with ``Δp = p·x/L`` read off the darkest place near where it should be."""
    guess = engine.figures(_FINE).dark_um
    darkest = min((engine.lands(_FINE, guess * k / 1000), guess * k / 1000) for k in range(900, 1101))[1]
    sideways = darkest * 1e-6 / _FINE.screen_m / engine.TRAVELLERS["electron"][0]
    return _FINE.slit_um * 1e-6 * sideways


def _full_width_um(s: engine.Setup) -> float:
    """The spot's full width at half the middle's height, by halving."""
    low, high, half = 0.0, engine.figures(s).dark_um, engine.lands(s, 0.0) / 2
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if engine.lands(s, mid) > half else (low, mid)
    return 2 * low


def _added(f: Callable[[float], float], end: float, steps: int) -> float:
    """Twice the area under ``f`` from naught to ``end``, by the midpoint rule."""
    width = end / steps
    return 2 * width * sum(f((i + 0.5) * width) for i in range(steps))


def _between_dark() -> float:
    dark = engine.figures(_THIN).dark_um
    return _added(lambda x: engine.lands(_THIN, x), dark, 400) / _THIN.slit_um


def _by_strips_mm() -> float:
    """The strip with half the light, from 300 strips of the slit, each wave with its own way."""
    slit, wave, away, strips = 1.572e-3, 650e-9, 2.0, 300
    places = [slit * ((i + 0.5) / strips - 0.5) for i in range(strips)]

    def falls(x: float) -> float:
        way = sum(cmath.exp(1j * math.pi * (x - at) ** 2 / (wave * away)) for at in places)
        return abs(way) ** 2 * (slit / strips) ** 2 / (wave * away)

    landed, x, step = 0.0, 0.0, 2e-6
    while True:
        more = 2 * step * falls(x + step / 2)
        if landed + more >= slit / 2:
            return 2000 * (x + step * (slit / 2 - landed) / more)
        landed, x = landed + more, x + step


CASES: tuple[Case, ...] = (
    Case(
        key="band",
        unit="mm",
        # 2 · 0.65 µm · 1000 mm/0.5 mm = 2.6 mm (2.4 mm for the source's 0.6 µm).
        expected=lambda: 2 * 0.65e-3 * 1000 / 0.5,
        measured=lambda: 2 * engine.figures(engine.Setup("light", 500.0, 1.0)).dark_um / 1000,
        tolerance=1e-9,
        sources=(_BAND,),
        setting={"traveller": "light", "slit_um": 500.0, "screen_m": 1.0},
    ),
    Case(
        key="product",
        unit="h",
        expected=lambda: 1.0,
        measured=_dark,
        # The darkest place is looked for in steps of a thousandth.
        tolerance=0.002,
        sources=(_PRODUCT,),
        setting=_setting(_FINE),
    ),
    Case(
        key="half",
        unit="h",
        expected=lambda: 0.89,
        measured=lambda: 0.07e-6 * _full_width_um(_VIENNA) * 1e-6 / 1.33 / engine.TRAVELLERS["c70"][0],
        # The source rounds 0.886 to two digits.
        tolerance=0.006,
        sources=(_HALF,),
        setting=_setting(_VIENNA),
    ),
    Case(
        key="vienna",
        unit="µm",
        expected=lambda: 43.0,
        measured=lambda: _full_width_um(_VIENNA),
        # The slit was known to 30 of its 70 nm.
        tolerance=0.43,
        sources=(_MEASURED,),
        setting=_setting(_VIENNA),
    ),
    Case(
        key="middle",
        unit="%",
        # The area of sinc² between its first zeros, out of 1: 90.3 %.
        expected=lambda: 100 * _added(lambda t: (math.sin(math.pi * t) / (math.pi * t)) ** 2, 1.0, 2000),
        measured=lambda: 100 * _between_dark(),
        # The screen at 2 m is not infinitely far.
        tolerance=1e-3,
        sources=(_PROFILE, _MOST),
        derived=True,
        setting=_setting(_THIN),
    ),
    Case(
        key="narrowest",
        unit="mm",
        expected=_by_strips_mm,
        measured=lambda: engine.figures(_NARROWEST).half_um / 1000,
        # 300 strips stand for all of the slit.
        tolerance=1e-3,
        sources=(_HUYGENS,),
        derived=True,
        setting=_setting(_NARROWEST),
    ),
)
