"""The pole's walk, checked: a rigid Earth's round against Euler's 305 days; the yielding at which the model lies closest to the path the
IERS measured, against the measured period of 433 days; what 100 mas are on the ground, against Wikipedia's 3.082 m; the free wobble's
size, against R. Gross's 0.15 arcseconds; the drift's direction, against the 80th meridian west; and the beat, out of 433 days and
the year (derived).

The task's references, Wikipedia's two articles, were read whole. **What is no proof**: the free wobble's size, its start and the drift
are themselves fitted to the IERS path (``chandler_wobble.py``), so ``size`` and ``drift`` hold that fit to other people's figures, not the
theory. The period is another matter: with everything else fitted anew at 29 or at 31 %, the model misses the path about twice as
far (with the constants left as fitted at 30 %, more than three times).

There is no time loop: the page draws the browser port (``simulate/chandler.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chandler_wobble as engine

_WIKI = "https://en.wikipedia.org/wiki/Chandler_wobble"
_MOTION = "https://en.wikipedia.org/wiki/Polar_motion"
_VENUS = "https://arxiv.org/abs/2505.08780"
_EULER = Source(
    cite="Wikipedia, “Chandler wobble”, §Predictions",
    url=_WIKI,
    quote="Based on the known ellipticity of the Earth, Euler predicted that it would have a period of 305 days.",
)
_PRINCIPLE = Source(
    cite="Wikipedia, “Polar motion”, §Principle, equation 1",
    url=_MOTION,
    quote="τE = 1/νE = A/(C − A) sidereal days ≈ 307 sidereal days ≈ 0.84 sidereal years",
)
_SEEN = Source(
    cite="Wikipedia, “Chandler wobble”",
    url=_WIKI,
    quote="It amounts to change of about 9 metres (30 ft) in the point at which the axis intersects the Earth's surface and has a "
    "period of 433 days.",
)
_LENGTHENED = Source(
    cite="P.-L. Phan, N. Rambaux, “Polar motion of Venus”, arXiv:2505.08780 (2025), section 4.3",
    url=_VENUS,
    quote="Solid mantle deformations slow down the wobble, lengthening its period by a factor of approximately |1 − sD/(C − A)| … "
    "This effect is more pronounced for fast-rotating planets, where the factor is expressed as |1 − k₂(cw)/k₂(f)|",
)
_PATH = Source(
    cite="International Earth Rotation and Reference Systems Service, series EOP C01 IAU2000, pole coordinates 1985.0 to 2005.0",
    url="https://datacenter.iers.org/data/latestVersion/EOP_C01_IAU2000_1846-now.txt",
    quote="COMB EARTH ROTATION DATA IN THE IERS FORMAT … MJD PM-X PM-Y",
)
_ARC = Source(
    cite="Wikipedia, “Polar motion”, §Principle",
    url=_MOTION,
    quote="100 mas subtends an arc length of 3.082 m, when converted to radians and multiplied by the Earth's polar radius "
    "(6,356,752.3 m).",
)
_SIZE = Source(
    cite="P.-L. Phan, N. Rambaux, “Polar motion of Venus”, arXiv:2505.08780 (2025), table 5, after R. Gross (2000)",
    url=_VENUS,
    quote="Earth 1.1855 ± 0.0030 [years] 0.15 ± 0.05 [arcsec] 5 ± 2 [m] … Earth's wobble amplitude is given here with its associated "
    "fluctuation.",
)
_DRIFT = Source(
    cite="Wikipedia, “Polar motion”, §Principle",
    url=_MOTION,
    quote="Finally, a secular polar drift of about 0.10 m per year in the direction of 80° west has been observed",
)

#: The yielding at which the model's round takes the measured 433 days, %.
_AT_433 = 100 * (1 - engine.figures(engine.Setup()).rigid_d / 433)


def _setting(yielding_pct: float = 30.0, chandler_m: float = 5.2, yearly_m: float = 2.3) -> dict[str, float | str]:
    return {"yielding_pct": yielding_pct, "chandler_m": chandler_m, "yearly_m": yearly_m}


def _closest_d() -> float:
    """One round at the slider's step that lies closest to the measured path."""
    tried = (engine.figures(engine.Setup(step / 2)) for step in range(2 * engine.MOST_YIELDING_PCT + 1))
    return min(tried, key=lambda f: f.miss_m).period_d


CASES: tuple[Case, ...] = (
    Case(
        key="euler",
        unit="d",
        expected=lambda: 305,
        measured=lambda: engine.figures(engine.Setup(0)).period_d,
        # Euler's bulge against today's: 303.6.
        tolerance=0.005,
        sources=(_EULER, _PRINCIPLE),
        setting=_setting(0.0),
    ),
    Case(
        key="closest",
        unit="d",
        expected=lambda: 433,
        measured=_closest_d,
        # Half a slider's step, 0.25 %, is a day and a half.
        tolerance=0.004,
        sources=(_SEEN, _LENGTHENED, _PATH),
        setting=_setting(),
    ),
    Case(
        key="ground",
        unit="m",
        expected=lambda: 3.082,
        measured=lambda: 100 * engine.MAS_M,
        # The source prints four digits.
        tolerance=1e-4,
        sources=(_ARC,),
        setting=_setting(),
    ),
    Case(
        key="size",
        unit="″",
        expected=lambda: 0.15,
        measured=lambda: engine.figures(engine.Setup(yearly_m=0)).widest_arcsec,
        # The source's own span, a third.
        tolerance=0.34,
        sources=(_SIZE,),
        setting=_setting(yearly_m=0.0),
    ),
    Case(
        key="drift",
        unit="°",
        expected=lambda: 80,
        measured=lambda: -math.degrees(math.atan2(engine.DRIFT_MAS[1], engine.DRIFT_MAS[0])),
        # The source has whole tens, and a longer time than these 20 years.
        tolerance=0.03,
        sources=(_DRIFT, _PATH),
        setting=_setting(),
    ),
    Case(
        key="beat",
        unit="a",
        expected=lambda: 433 / (433 - 365.25),
        measured=lambda: engine.figures(engine.Setup(_AT_433)).beat_y or 0.0,
        tolerance=1e-6,
        sources=(_SEEN,),
        setting=_setting(_AT_433),
        derived=True,
    ),
)
