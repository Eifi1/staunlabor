"""The afterimage, checked: the hues people matched after an orange and after a
blue cross, against Witzel's measured means; how closely the model's shifts off
the opposite colour follow all 24 measured ones, against the agreement his own
cone model reached; the blue cones' answer to the grey after the green cross, by
hand from CIELUV and von Kries' rule (derived); what twenty seconds build up,
against Kelly and Martinez-Uriegas' time constant; and the width on a wall two
metres off (derived from Emmert's law).

The first three are measurements, so page and measurement differ by more than
rounding; each tolerance is chosen so that the plain opposite colour would fail.
Kelly and Martinez-Uriegas' paper is behind a paywall: only its abstract was read.
The expected values are the sources' numbers or their formulas worked by hand,
never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour_afterimage as engine

_CITE = "C. Witzel, “The non-opponent nature of colour afterimages”, Communications Psychology 3, 154 (2025)"
_URL = "https://doi.org/10.1038/s44271-025-00331-5"

_TASK = Source(
    cite=f"{_CITE}, Methods, Experiment 1",
    url=_URL,
    quote="In each trial, the inducer display (Fig. 2a) was shown for 20 s (Experiment 1a) and 30 s (Experiment 1b). … "
    "After this adaptation period, observers determined which of the nine comparisons was the closest match to the "
    "afterimage colour while seeing the afterimage in the centre",
)
_ORANGE = Source(
    cite=f"{_CITE}, Supplementary Table S2, Experiment 1b (Nr, L*, Hue, chr, u*, v*, L*, chr, Hue of the afterimage, "
    "Dummy, M, df, t, p, Naming)",
    url=_URL,
    quote="4 70 45 71 50.2 50.2 70 71 240.3 156, 174, 203 15.3 50 6.6 *** O B",
)
_BLUE = Source(
    cite=f"{_CITE}, Supplementary Table S2, Experiment 1b (the same columns)",
    url=_URL,
    quote="17 70 240 71 -35.5 -61.5 70 71 48.6 186, 167, 138 -11.4 50 -4.7 *** B O",
)
_FOLLOWS = Source(
    cite=f"{_CITE}, Results, Experiment 1",
    url=_URL,
    quote="The deviations of the measured afterimage hues from cone-opponent hues featured very similar peaks (black "
    "curve in Fig. 2c) and were thus strongly correlated with the predictions of the cone-adaptation model (Pearson "
    "r(22) = 0.81, CI95% = [0.61, 0.92], p < 0.001).",
)
_MODEL = Source(
    cite=f"{_CITE}, Methods, First-stage adaptation",
    url=_URL,
    quote="Cone contrasts (CC) are Weber fractions, calculated as the difference between cone excitations of the "
    "stimulus (LMS) and cone excitations of the adapting colour (LMS0) relative to the cone excitations of the "
    "adapting colour: CC = (LMS-LMS0)/LMS0. … Local adaptation to the inducer is modelled by inserting the cone "
    "excitations of the inducer, iLMS, instead of the background into LMS0.",
)
_CHROMA = Source(
    cite=f"{_CITE}, Methods, Stimuli and Models",
    url=_URL,
    quote="In Experiment 1b, twenty-four inducers were sampled along a hue circle in CIELUV at chroma 71 and equal steps "
    "of 15 deg … chroma was kept constant at 30 for all comparison colours. … As an estimate of the strength of "
    "adaptation, adapting chroma for modelling afterimages was set to the chroma of the comparison colours in "
    "Experiment 1",
)
_CIELUV = Source(
    cite="Wikipedia, “CIELUV”, §The forward transformation",
    url="https://en.wikipedia.org/wiki/CIELUV",
    quote="u* = 13 L* · (u′ − u′n), v* = 13 L* · (v′ − v′n) … u′ = 4X/(X + 15Y + 3Z) … v′ = 9Y/(X + 15Y + 3Z)",
)
_KELLY = Source(
    cite="D. H. Kelly, E. Martinez-Uriegas, “Measurements of chromatic and achromatic afterimages”, "
    "J. Opt. Soc. Am. A 10, 29–37 (1993), abstract",
    url="https://doi.org/10.1364/josaa.10.000029",
    quote="both types of afterimage build up and decay exponentially, with a (1/e) time constant of 4-8 s",
)
_EMMERT = Source(
    cite="Wikipedia, “Emmert's law”",
    url="https://en.wikipedia.org/wiki/Emmert%27s_law",
    quote="He noted that an afterimage appeared to increase in size when projected to a greater distance. … However, the "
    "increase in perceived size is much less than would be predicted by geometry",
)

#: The sRGB white, written out again by hand.
_X_N, _Y_N, _Z_N = 0.9505, 1.0, 1.089


def _blue_cones_answer(hue_deg: float, chroma: float, stare_s: float) -> float:
    """``S`` is ``Z``, and ``Z/Y = (12 − 3u′ − 20v′)/(4v′)``: the cross's over the grey's is what the blue
    cones get; they drift 30/71 of the way there, as far as the stare lets them, and answer by the inverse."""
    d = _X_N + 15 * _Y_N + 3 * _Z_N
    u = 4 * _X_N / d + chroma * math.cos(math.radians(hue_deg)) / (13 * 70)
    v = 9 * _Y_N / d + chroma * math.sin(math.radians(hue_deg)) / (13 * 70)
    given = (12 - 3 * u - 20 * v) / (4 * v) / (_Z_N / _Y_N)
    drift = 30 / 71 * (1 - math.exp(-stare_s / 6))
    return 1 / (1 + drift * (given - 1))


def _setting(hue_deg: float, stare_s: float, wall_m: float = 2.0) -> dict[str, float | str]:
    return {"hue_deg": hue_deg, "stare_s": stare_s, "wall_m": wall_m}


CASES: tuple[Case, ...] = (
    Case(
        key="orange",
        unit="°",
        expected=lambda: 240.3,
        measured=lambda: engine.figures(engine.Stare(hue_deg=45.0, stare_s=30.0)).after_deg,
        # 237.1 against a mean of 240.3; the opposite colour, 225, is 6.4 % off.
        tolerance=0.02,
        sources=(_ORANGE, _TASK),
        setting=_setting(45.0, 30.0),
    ),
    Case(
        key="blue",
        unit="°",
        expected=lambda: 48.6,
        measured=lambda: engine.figures(engine.Stare(hue_deg=240.0, stare_s=30.0)).after_deg,
        # 47.1 against a mean of 48.6; the opposite colour, 60, is 23 % off.
        tolerance=0.1,
        sources=(_BLUE, _TASK),
        setting=_setting(240.0, 30.0),
    ),
    Case(
        key="all_hues",
        unit="",
        expected=lambda: 0.81,
        measured=lambda: engine.agreement().correlation,
        # The source's interval reaches 0.92, 14 % above its 0.81.
        tolerance=0.14,
        sources=(_FOLLOWS, _CHROMA),
        setting=_setting(135.0, 30.0),
    ),
    Case(
        key="blue_cones",
        unit="",
        # 0.483 of the grey's light for the blue cones: 1/(1 − 0.4225 · 0.964 · 0.517) = 1.267.
        expected=lambda: _blue_cones_answer(135.0, 71.0, 20.0),
        measured=lambda: engine.figures(engine.Stare()).answers[2],
        # The same formulas by another hand.
        tolerance=1e-9,
        sources=(_MODEL, _CHROMA, _CIELUV),
        derived=True,
        setting=_setting(135.0, 20.0),
    ),
    Case(
        key="build_up",
        unit="%",
        expected=lambda: 100 * (1 - math.exp(-20 / 6)),
        measured=lambda: 100 * engine.figures(engine.Stare()).built,
        # With 4 s it is 99.3 %, with 8 s 91.8 %: 3 and 5 % off the middle's 96.4.
        tolerance=0.05,
        sources=(_KELLY,),
        setting=_setting(135.0, 20.0),
    ),
    Case(
        key="wall",
        unit="",
        expected=lambda: 2.0 / 0.5,
        measured=lambda: engine.figures(engine.Stare(wall_m=2.0)).wall_scale,
        tolerance=1e-12,
        sources=(_EMMERT,),
        derived=True,
        setting=_setting(135.0, 20.0),
    ),
)
