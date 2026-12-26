"""The finger made of points, checked: the chance that two different fingers share 12 of 36 points, and 12 of 12, against
Pankanti, Prabhakar and Jain's table 3; into how many places they divide a print, against the same table; how closely the
points lie, against Kingston's count; how many points agree by chance in one position (derived); and that going once round a
point adds one line (derived).

The random draws are held to nothing outside: the unit test compares their scatter with the paper's 97.5 %. The page draws
the browser port (``simulate/fingerprint.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ridge_matching as engine

_PAPER = (
    "S. Pankanti, S. Prabhakar, A. K. Jain, On the Individuality of Fingerprints, IEEE Transactions on Pattern Analysis "
    "and Machine Intelligence 24, 1010 (2002)"
)
_URL = "https://biometrics.cse.msu.edu/Publications/Fingerprint/PankantiPrabhakarJain_FpIndividuality_PAMI02.pdf"
_ABSTRACT = Source(
    cite=f"{_PAPER}, abstract",
    url=_URL,
    quote="For example, the probability that a fingerprint with 36 minutiae points will share 12 minutiae points with "
    "another arbitrarily chosen fingerprint with 36 minutiae points is 6.10 × 10−8.",
)
_TABLE_3 = Source(
    cite=f"{_PAPER}, table 3 (M, m, n, q; the probability)",
    url=_URL,
    quote="104, 26, 26, 12: 3.87 × 10−9 … 176, 36, 36, 12: 6.10 × 10−8 … 70, 12, 12, 12: 1.22 × 10−20. The entry "
    "(70, 12, 12, 12) corresponds to the 12-point guideline.",
)
_DIRECTION = Source(
    cite=f"{_PAPER}, §3.1",
    url=_URL,
    quote="from which we determined that P(min(|θ′i − θj|, 360 − |θ′i − θj|) ≤ 22.5°) = 0.267; i.e., l = 0.267.",
)
_AREA = Source(
    cite=f"{_PAPER}, §4",
    url=_URL,
    quote="The average values of A for the MSU_DBI and the MSU_VERIDICOM databases are 67,415 pixels and 28,383 pixels, "
    "respectively.",
)
_CELLS = Source(
    cite=f"{_PAPER}, §3",
    url=_URL,
    quote="the value of M in (19) should therefore be changed from M = A/C to M = (A/w)/(2r0), where 2r0 is the length "
    "tolerance in minutiae location.",
)
_DENSITY = Source(
    cite=f"{_PAPER}, §4",
    url=_URL,
    quote="fingerprint images from the minutiae density of 0.246 minutiae/mm2 estimated by Kingston (cf. [34]) from 100 "
    "fingerprints",
)
_CARDS = Source(
    cite=f"{_PAPER}, §3, on equation (18)",
    url=_URL,
    quote="If m cards are drawn from the first (template) deck without replacement and n cards are drawn from the second "
    "(input) deck without replacement, the probability of matching exactly ρ cards among the cards drawn is given by the "
    "hypergeometric distribution in (18).",
)
_SPIRAL = Source(
    cite="K. G. Larkin, P. A. Fletcher, A coherent framework for fingerprint analysis: are fingerprints holograms?, "
    "Optics Express 15, 8667 (2007), §2",
    url="https://doi.org/10.1364/OE.15.008667",
    quote="The spiral phase allows an abrupt change in the local fringe density, either inserting or deleting a ridge.",
)

_PAGE = engine.Setup()


def _setting(setup: engine.Setup, who: str, tries: int) -> dict[str, float | str]:
    return {"needed": setup.needed, "read": setup.read, "seed": setup.seed, "who": who, "tries": tries}


def _mean_fixed() -> float:
    """What the chances of the page's one position add up to, each count times its chance."""
    return sum(agree * chance for agree, chance in enumerate(engine.fixed_chances(_PAGE.read)))


def _lines_added() -> float:
    """How far the phase climbs on a small way round the owner's first point, in whole turns."""
    finger = engine.make_finger(_PAGE.seed, 0)
    point = finger.points[0]
    steps, climbed = 720, 0.0
    way = [2 * math.pi * k / steps for k in range(steps + 1)]
    psi = [engine.phase(finger, point.x_mm + 0.2 * math.cos(a), point.y_mm + 0.2 * math.sin(a)) for a in way]
    for here, after in pairwise(psi):
        climbed += (after - here + math.pi) % (2 * math.pi) - math.pi
    return climbed / (2 * math.pi)


CASES: tuple[Case, ...] = (
    Case(
        key="shared",
        unit="",
        expected=lambda: 6.10e-8,
        measured=lambda: engine.chance_of(176, 36, 36, 12),
        # The paper prints its 0.267 rounded; twelve factors of it carry that along.
        tolerance=0.02,
        sources=(_ABSTRACT, _TABLE_3, _DIRECTION),
        setting=_setting(_PAGE, "stranger", 6),
    ),
    Case(
        key="guideline",
        unit="",
        expected=lambda: 1.22e-20,
        measured=lambda: engine.chance_of(70, 12, 12, 12),
        # As above.
        tolerance=0.02,
        sources=(_TABLE_3, _DIRECTION),
        setting=_setting(_PAGE, "stranger", 6),
    ),
    Case(
        key="cells",
        unit="",
        expected=lambda: 104.0,
        # 500 pixels to the inch.
        measured=lambda: engine.cells(28_383 * (25.4 / 500) ** 2),
        # The paper rounds to a whole number of places.
        tolerance=5e-3,
        sources=(_CELLS, _AREA, _TABLE_3),
        setting=_setting(_PAGE, "owner", 10),
    ),
    Case(
        key="density",
        unit="1/mm²",
        expected=lambda: 0.246,
        measured=lambda: engine.POINTS / engine.AREA_MM2,
        # The page takes a whole number of points.
        tolerance=5e-3,
        sources=(_DENSITY,),
        setting=_setting(engine.Setup(read=1.0), "owner", 10),
    ),
    Case(
        key="by_chance",
        unit="",
        # 36 stored and 29 read points, 208 places.
        expected=lambda: 36 * 29 * 0.267 / 208,
        measured=_mean_fixed,
        tolerance=1e-9,
        sources=(_CARDS, _DIRECTION),
        derived=True,
        setting=_setting(_PAGE, "stranger", 10),
    ),
    Case(
        key="one_line",
        unit="",
        expected=lambda: 1.0,
        measured=_lines_added,
        tolerance=1e-9,
        sources=(_SPIRAL,),
        derived=True,
        setting=_setting(engine.Setup(read=1.0), "owner", 10),
    ),
)
