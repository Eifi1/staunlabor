"""Motion hides the change, checked: the fit's threshold against the paper's own worked example; against a later
experiment of the same laboratory with fifteen dots; from how far to look, against the paper's screen and seat; and, derived
from its equations, the page's index, the time until the next dot stands in one's place, and what a faster change asks for.

Read on 2026-12-25: Choi, Bovik & Cormack 2014, whole, and 2016, in part, both from their laboratory's own site. Suchow
& Alvarez 2011 was read in its abstract only (the publisher's page answers with a check). What is measured is what
the page shows through its port (``simulate/motionsilence.ts``).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motion_silencing as engine

_CHOI = (
    "L. K. Choi, A. C. Bovik, L. K. Cormack, “Spatiotemporal flicker detector model of motion silencing”, "
    "Perception 43 (2014) 1286–1302"
)
_CHOI_URL = "https://doi.org/10.1068/p7772"
_EXAMPLE = Source(
    cite=f"{_CHOI}, §3",
    url=_CHOI_URL,
    quote="For example, when the flicker frequency is 1/4 Hz, and dot spacing is π/12 radians (the third circle marker in "
    "figure 3a), the salient change of luminance stops when velocity is roughly 14.57 deg s–1.",
)
_RING = Source(
    cite=f"{_CHOI}, §2.2",
    url=_CHOI_URL,
    quote="around a red central fixation mark at a distance of 6.42 deg (242 pixels) from the center. Each dot was "
    "0.92 deg (35 pixels) in diameter.",
)
_SCREEN = Source(
    cite=f"{_CHOI}, §2.3",
    url=_CHOI_URL,
    quote="The spatial resolution was 1366 × 768 with a pixel density of 96 ppi (38 pixels cm–1). … The viewing distance "
    "was approximately 57 cm.",
)
_FIT = Source(
    cite=f"{_CHOI}, appendix, A4 and A5",
    url=_CHOI_URL,
    quote="b = αΔx + β, (A4) where α = –1.4622 and β = 6.9720. … vth = Δx exp(b)(fflicker)^a. (A5) The threshold of the "
    "velocity for silencing is a function of dot spacing and flicker frequency.",
)
_POWER = Source(
    cite=f"{_CHOI}, appendix, after A3",
    url=_CHOI_URL,
    quote="a was found to be approximately 0.2725 from the human experimental data, and b could be calculated from a least "
    "squares fit.",
)
_INDEX = Source(
    cite=f"{_CHOI}, appendix, “Motion silencing index”",
    url=_CHOI_URL,
    quote="The motion silencing index (MSI) represents the degree of silencing for an arbitrary stimulus as a ratio of v to "
    "vth",
)
_REPLACE = Source(
    cite=f"{_CHOI}, §3",
    url=_CHOI_URL,
    quote="The time for dot replacement (Δt, the reciprocal amount of time it takes for one dot to move to the position "
    "formerly occupied by its neighbor) when silencing occurs can be calculated by dividing Δx by vth",
)
_LATER = Source(
    cite="L. K. Choi, A. C. Bovik, L. K. Cormack, “The effect of eccentricity and spatiotemporal energy on motion "
    "silencing”, Journal of Vision 16(5):19 (2016), Discussion",
    url="https://doi.org/10.1167/16.5.19",
    quote="The average of the threshold velocities was 240.3, 165.0, 115.0, and 97.8 angular degree/s at eccentricities 4°, "
    "7°, 10°, and 13°, respectively, at 2π/15 angular dot spacing and 1/4-Hz dot flicker frequency.",
)

#: The page's ring: 24 dots, a round of 4 s, 180° a second.
_PAGE = engine.Ring()


def _fit(dots: int, hertz: float) -> float:
    """The paper's A5 by hand, degrees of turning a second."""
    spacing = 2 * math.pi / dots
    return spacing * math.exp(-1.4622 * spacing + 6.9720) * hertz**0.2725


CASES: tuple[Case, ...] = (
    Case(
        key="example",
        unit="°/s",
        expected=lambda: 14.57,
        measured=lambda: engine.figures(_PAGE).threshold_eye_deg_s,
        # The measured point against the line fitted through all twenty: 14.62.
        tolerance=0.005,
        sources=(_EXAMPLE, _RING),
        setting=asdict(_PAGE),
    ),
    Case(
        key="fifteen",
        unit="°/s",
        expected=lambda: 165.0,
        measured=lambda: engine.figures(engine.Ring(dots=15)).threshold_deg_s,
        # Another experiment, other people, four rings turning at once, the one compared 7° out instead of 6.42°: agreement to a tenth would do.
        tolerance=0.1,
        sources=(_LATER, _FIT),
        setting=asdict(engine.Ring(dots=15)),
    ),
    Case(
        key="seat",
        unit="",
        # 57 cm over the ring's width of 2 · 242 pixels at 38 to the centimetre: 4.475.
        expected=lambda: 57 / (2 * 242 / 38),
        measured=lambda: engine.figures(_PAGE).distance_widths,
        # "Approximately 57 cm", and 96 pixels an inch rounded to 38 a centimetre.
        tolerance=0.01,
        sources=(_RING, _SCREEN),
        setting=asdict(_PAGE),
    ),
    Case(
        key="index",
        unit="",
        # 180° a second over the fit's 130.48.
        expected=lambda: 180 / _fit(24, 1 / 4),
        measured=lambda: engine.figures(_PAGE).index,
        tolerance=1e-9,
        sources=(_INDEX, _FIT, _POWER),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="next_dot",
        unit="s",
        # 24 dots are 15° apart; at 180° a second that is a twelfth of a second.
        expected=lambda: 15 / 180,
        measured=lambda: engine.figures(_PAGE).replace_s or 0.0,
        tolerance=1e-9,
        sources=(_REPLACE,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="quicker",
        unit="",
        # Six times as many rounds a second: 6 to the power 0.2725, 1.63.
        expected=lambda: 6**0.2725,
        measured=lambda: (
            engine.figures(engine.Ring(period_s=2.0)).threshold_deg_s
            / engine.figures(engine.Ring(period_s=12.0)).threshold_deg_s
        ),
        tolerance=1e-9,
        sources=(_FIT, _POWER),
        derived=True,
        setting=asdict(engine.Ring(period_s=2.0)),
    ),
)
