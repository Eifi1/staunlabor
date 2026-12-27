"""Stare until it is gone, checked: the time until a soft edge vanished before the 21 people of Levinson, Pack and Baillet,
against the model set to their picture; their pause at 2 degrees, against the line laid through their three; and, derived, the
time with the eye quite still, what a jump brings back, the edge from which it brings nothing back, and the average wait for a
long enough pause, by adding up the failed ones.

The study's colours were equally bright and faint; the strength 1.8 is chosen so that the model's pause at 4 degrees is theirs. The wait is
not fitted. The study cut every trial at 20 s, the model does not: at this edge that changes little. The expected values are the sources' numbers or their formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import troxler_fading as engine

_CITE = (
    "M. Levinson, C. C. Pack, S. Baillet, “Stimulus-dependent delay of perceptual filling-in by microsaccades”, "
    "Journal of Vision 25(8):8 (2025)"
)
_URL = "https://doi.org/10.1167/jov.25.8.8"

_WAIT = Source(
    cite=f"{_CITE}, Results",
    url=_URL,
    quote="Filling-in was reported in the majority of main trials (mean, 95.4% ± 4.75; mean ± standard deviation across "
    "participants), with an average FT of 7.51 ± 0.48 seconds (mean ± standard error). … The average microsaccade rate "
    "across the task was 0.89 ± 0.12 Hz",
)
_PICTURE = Source(
    cite=f"{_CITE}, Methods, Stimuli and task",
    url=_URL,
    quote="The center and periphery were separated by a circular boundary, with a width equal to 12% of the center's "
    "radius … Boundary eccentricity was determined by the radius of the center disk, measured in visual angle, with "
    "three sizes: 2° (small), 4° (medium), and 6° (large).",
)
_LIMIT = Source(
    cite=f"{_CITE}, Methods",
    url=_URL,
    quote="The stimulus disappeared either 1 second after the spacebar press or automatically after 20 seconds from stimulus "
    "onset if no response was given.",
)
_PAUSES = Source(
    cite=f"{_CITE}, Results",
    url=_URL,
    quote="Average immobilization times were 2,220 ± 242 ms for the 2° eccentricity condition, 2,057 ± 229 ms for 4°, "
    "and 1,903 ± 184 ms for 6°.",
)
_LOCAL = Source(
    cite="C. A. Burbeck, D. H. Kelly, “Role of local adaptation in the fading of stabilized images”, "
    "J. Opt. Soc. Am. A 1, 216–220 (1984), abstract",
    url="https://doi.org/10.1364/josaa.1.000216",
    quote="We conclude that the fading of these stabilized gratings can be accounted for completely by local adaptation "
    "(the process underlying the formation of negative afterimages.",
)
_TAU = Source(
    cite="D. H. Kelly, E. Martinez-Uriegas, “Measurements of chromatic and achromatic afterimages”, "
    "J. Opt. Soc. Am. A 10, 29–37 (1993), abstract",
    url="https://doi.org/10.1364/josaa.10.000029",
    quote="both types of afterimage build up and decay exponentially, with a (1/e) time constant of 4-8 s",
)
_JUMPS = Source(
    cite="M. B. McCamy et al., “Microsaccadic efficacy and contribution to foveal and peripheral vision”, "
    "J. Neurosci. 32(27), 9194–9204 (2012), Results",
    url="https://doi.org/10.1523/JNEUROSCI.0515-12.2012",
    quote="microsaccadic efficacy grew linearly with microsaccade magnitude, at a rate of a 20% increase in efficacy for "
    "every 0.25° increase in magnitude",
)
_POISSON = Source(
    cite="Wikipedia, “Exponential distribution”",
    url="https://en.wikipedia.org/wiki/Exponential_distribution",
    quote="the exponential distribution … is the probability distribution of the distance between events in a Poisson point "
    "process, i.e., a process in which events occur continuously and independently at a constant average rate",
)


def _setting(edge_deg: float, distance_deg: float, strength: float, jumps_per_s: float) -> dict[str, float | str]:
    return {
        "edge_deg": edge_deg,
        "distance_deg": distance_deg,
        "strength": strength,
        "jumps_per_s": jumps_per_s,
    }


def _wait_by_hand() -> float:
    """The page's ring: the pause needed is ``6·ln(3·0.375/0.8)``; of the pauses, the share ``p`` is long enough, so
    ``1/p − 1`` fail first, each ``1/f − g·p/(1 − p)`` long on average. Then the long one, ``g`` of it; the first fading adds what it
    takes longer than ``g``, so ``6·ln 3`` in its place."""
    rate, pause = 0.9, 6 * math.log(3 * 0.375 / 0.8)
    enough = math.exp(-rate * pause)
    failed = 1 / enough - 1
    each = 1 / rate - pause * enough / (1 - enough)
    return failed * each + 6 * math.log(3)


CASES: tuple[Case, ...] = (
    Case(
        key="study",
        unit="s",
        expected=lambda: 7.51,
        measured=lambda: engine.figures(engine.Ring(0.48, 4.0, 1.8, 0.89)).expected_s,
        # Two of the source's standard errors, 0.96 s: 13 %. The page is 2.8 % off, which is closer than the model deserves.
        tolerance=0.13,
        sources=(_WAIT, _PICTURE, _LIMIT),
        setting=_setting(0.48, 4.0, 1.8, 0.89),
    ),
    Case(
        key="near",
        unit="s",
        expected=lambda: 2.220,
        measured=lambda: engine.figures(engine.Ring(0.48, 2.0, 1.8, 0.89)).pause_s,
        # One standard error of the source is 11 %; the line was laid through this very point.
        tolerance=0.11,
        sources=(_PAUSES,),
        setting=_setting(0.48, 2.0, 1.8, 0.89),
    ),
    Case(
        key="still",
        unit="s",
        expected=lambda: 6 * math.log(3),
        measured=lambda: engine.figures(engine.Ring()).still_s,
        tolerance=1e-9,
        sources=(_LOCAL, _TAU),
        derived=True,
        setting=_setting(0.8, 4.0, 3.0, 0.9),
    ),
    Case(
        key="jump",
        unit="%",
        expected=lambda: 100 * 0.375 / 1.5,
        measured=lambda: 100 * engine.figures(engine.Ring(edge_deg=1.5)).share,
        tolerance=1e-9,
        sources=(_JUMPS,),
        derived=True,
        setting=_setting(1.5, 4.0, 3.0, 0.9),
    ),
    Case(
        key="limit",
        unit="°",
        expected=lambda: 3 * 0.375,
        measured=lambda: engine.figures(engine.Ring(edge_deg=1.12)).limit_deg,
        tolerance=1e-9,
        sources=(_JUMPS, _LOCAL),
        derived=True,
        setting=_setting(1.12, 4.0, 3.0, 0.9),
    ),
    Case(
        key="wait",
        unit="s",
        expected=_wait_by_hand,
        measured=lambda: engine.figures(engine.Ring()).expected_s,
        tolerance=1e-9,
        sources=(_POISSON,),
        derived=True,
        setting=_setting(0.8, 4.0, 3.0, 0.9),
    ),
)
