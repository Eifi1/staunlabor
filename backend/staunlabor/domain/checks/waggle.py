"""The dance that shows the way, checked: a dance 40° to the left for flowers 40° to the
left of the sun; one a quarter turn to the right for flowers in the west at true noon; the
run's time for 1.7 km, a point of the measurement the line was fitted to, and for 4.5 km,
far beyond it, from von Frisch; how fast the dance turns at noon (derived); and how far
beside the flowers dances point (derived).

What is measured is the engine's
:func:`~staunlabor.domain.experiments.waggle_dance.figures`, which the page shows through
its port (``simulate/waggle.ts``, held to the engine by ``engine-cases.json``). The expected
values are the sources', worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import waggle_dance as engine

_CITE_NOBEL = "K. von Frisch, “Decoding the language of the bee”, Nobel lecture, 12 December 1973, p. {page}"
_URL_NOBEL = "https://www.nobelprize.org/uploads/2018/06/frisch-lecture.pdf"

_LEFT = Source(
    cite=_CITE_NOBEL.format(page="79–80"),
    url=_URL_NOBEL,
    quote="If the goal lies in the direction of the sun, the tail-wagging dance points upward. If the goal is located "
    "40º to the left of the sun’s position, the dancer shifts the straight run 40º to the left of the vertical, and "
    "so forth",
)
_FAR = Source(
    cite=_CITE_NOBEL.format(page=79),
    url=_URL_NOBEL,
    quote="Longer distances are expressed symbolically by longer tail-wagging times. For distances of 200 to 4500 m, "
    "they increase from about 0.5 second to about 4 seconds",
)
_OPPOSITE = Source(
    cite=_CITE_NOBEL.format(page=79),
    url=_URL_NOBEL,
    quote="As the day advances the direction changes by the same angle as that traversed by the sun in the meantime, "
    "but in the opposite rotation.",
)
_WEST = Source(
    cite="R. Schürch and M. J. Couvillon, “Too much noise on the dance floor: Intra- and inter-dance angular error in "
    "honey bee waggle dances”, Communicative & Integrative Biology 6, e22298 (2013), caption of Figure 1",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3655781/",
    quote="A honey bee is dancing on a comb to indicate the position of a food source … west of the hive … As the day "
    "progresses, the sun’s location on the horizon moves from east to south, so the food is now 90° right of the sun "
    "and the bee is likewise dancing at 90° on the comb",
)
_RUN = Source(
    cite="P. L. Kohl and B. Rutschmann, “Honey bees communicate distance via non-linear waggle duration functions”, "
    "PeerJ 9, e11187 (2021), Results",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC8029670/",
    quote="Waggle phase durations increased by 5.4 times from 0.41 ± 0.10 s at 100 m to 2.20 ± 0.19 s at 1.7 km "
    "(throughout this section, results are reported as means ± SDs).",
)
_AZIMUTH = Source(
    cite="U.S. Naval Observatory, “Computing Altitude and Azimuth from Greenwich Apparent Sidereal Time”",
    url="https://aa.usno.navy.mil/faq/alt_az",
    quote="The azimuth is found from the formula: tan A = -sin(LHA) / [tan(δ) cos(φ) - sin(φ) cos(LHA)]",
)
_KAPPA = Source(
    cite="B. D. Ohlinger, M. J. Couvillon, L. W. Carstensen and R. Schürch, “Good fences make good neighbors: "
    "adjacent honey bee colonies locally partition their foraging across landscapes”, Ecology and Evolution 15, "
    "e71401 (2025), Methods",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC12081323/",
    quote="we used repeated Monte Carlo sampling from a universal calibration model to simulate the distance component "
    "of the dance, and from a von Mises distribution with an appropriate concentration parameter (k = 24.5) to "
    "simulate the angular component of the dance",
)

#: 21 June. At nine the sun is at 89.9°, at 13:27 in the south.
_JUNE = {"day": 172}
_LEFT_SET = {"distance_m": 1000.0, "bearing_deg": 50.0, "clock_h": 9.0, **_JUNE}
_WEST_SET = {"distance_m": 1000.0, "bearing_deg": 270.0, "clock_h": 13.45, **_JUNE}
_NOON_SET = {"distance_m": 1000.0, "bearing_deg": 180.0, "clock_h": 13.0, **_JUNE}
_RUN_SET = {"distance_m": 1700.0, "bearing_deg": 165.0, "clock_h": 11.0, **_JUNE}
_FAR_SET = {**_RUN_SET, "distance_m": 4500.0}
_ASIDE_SET = {**_RUN_SET, "distance_m": 1000.0}


def _figures(setting: dict[str, float]) -> engine.DanceFigures:
    return engine.figures(engine.Flowers(**setting))  # type: ignore[arg-type]


def _hand_noon() -> float:
    """The sun's azimuth at true noon, degrees an hour: 15 cos δ/sin(φ − δ)."""
    phi, delta = math.radians(47.5), math.radians(23.44)
    return -15 * math.cos(delta) / math.sin(phi - delta)


CASES: tuple[Case, ...] = (
    Case(
        key="left",
        unit="°",
        expected=lambda: -40.0,
        measured=lambda: _figures(_LEFT_SET).dance_deg,
        # The bearing is set to a whole degree: half of one is 1.25 % of 40.
        tolerance=0.0125,
        sources=(_LEFT,),
        setting=_LEFT_SET,
    ),
    Case(
        key="west",
        unit="°",
        expected=lambda: 90.0,
        measured=lambda: _figures(_WEST_SET).dance_deg,
        # The clock to the minute: the sun moves half a degree in one, 0.6 % of 90.
        tolerance=0.006,
        sources=(_WEST,),
        setting=_WEST_SET,
    ),
    Case(
        key="run",
        unit="s",
        expected=lambda: 2.20,
        measured=lambda: _figures(_RUN_SET).run_s,
        # The dances' own standard deviation: 0.19 of 2.20 s.
        tolerance=0.19 / 2.20,
        sources=(_RUN,),
        setting=_RUN_SET,
    ),
    Case(
        key="far",
        unit="s",
        expected=lambda: 4.0,
        measured=lambda: _figures(_FAR_SET).run_s,
        # "about 4 seconds": rounded to the second, half of which is an eighth of 4.
        tolerance=0.125,
        sources=(_FAR,),
        setting=_FAR_SET,
    ),
    Case(
        key="noon",
        unit="°",
        expected=_hand_noon,
        measured=lambda: _figures(_NOON_SET).turn_deg,
        # The rate at noon itself against a whole hour round it, in which the sun is a little slower.
        tolerance=0.03,
        sources=(_AZIMUTH, _OPPOSITE),
        derived=True,
        setting=_NOON_SET,
    ),
    Case(
        key="aside",
        unit="m",
        # 1/√24.5 = 0.2020; twice the sine of half of it, times a kilometre.
        expected=lambda: 1000 * 2 * math.sin(0.5 / math.sqrt(24.5)),
        measured=lambda: _figures(_ASIDE_SET).aside_m,
        tolerance=1e-9,
        sources=(_KAPPA,),
        derived=True,
        setting=_ASIDE_SET,
    ),
)
