"""The giant swing, checked: the speed at the bottom and the force on the bar against three filmed gymnasts (Prassas and Kelley); the
force on a stretched body that falls from the handstand, where a swing without a bend stops, and what a bend at once wins, each derived
from the energies by hand.

The task's references were written from memory: Wikipedia has no article "Giant swing" on the skill; its "Giant (gymnastics)" and
"Horizontal bar" name neither a force nor an energy. Those are from papers in the open archive of the International Society of
Biomechanics in Sports. Yeadon and Hiley's "The mechanics of the backward giant circle on the high bar" (2000), the best known
model, was found but not read: its open copies were gone or behind a challenge. Kopp and Reid's measured forces (1980) are taken from Prassas
and Kelley's account of them. Prassas and Kelley's own forces are worked out from the film; they had no gauge on the bar.

The measured cases are loose on purpose: the gymnasts are not the athlete whose body the model has, they swung with another grip, and
they bent. Prassas and Kelley's text gives increments that do not fit two of the three handstand speeds of their table; the table's are
taken, and with the text's the speed at the bottom would hardly differ. The expected values are worked by hand from the sources, never by the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import high_bar_giant as engine

_URL_PRASSAS = "https://ojs.ub.uni-konstanz.de/cpa/article/view/1477/1321"
_CITE_PRASSAS = (
    "S. G. Prassas, D. L. Kelley, “Mechanical analysis of the inverted giant swing”, ISBS Conference Proceedings"
)

_SPEEDS = Source(
    cite=f"{_CITE_PRASSAS}, table II (initial position: 2.290, 1.820, 1.660 m/s; end of quadrant II: 6.400, 6.160, 6.070 m/s)",
    url=_URL_PRASSAS,
    quote="Table II presents, radius of gyration and CM velocity at selected positions.",
)
_FORCES = Source(
    cite=f"{_CITE_PRASSAS}, summary",
    url=_URL_PRASSAS,
    quote="the technique of subject B resulted in a smaller loss in CM velocity in the ascending phase of the swing, and generated the "
    "smallest forces on the bar (4.39, 4.02, and 4.63 times body weight for subjects A, B, and C, respectively)",
)
_BODY = Source(
    cite="P. Huber, C. Cagran, W. Müller, “Inertia tensor during high bar giant swings”, ISB Congress (2009)",
    url="https://media.isbweb.org/images/conf/2009/data/pdf/407.pdf",
    quote="changes from 41.1 kg·m2 (ϕ = 0°) to 98.5 kg·m2 (ϕ = 90°)",
)
_LOSS = Source(
    cite="A. Okamoto, S. Sakurai, Y. Ikegami, K. Yabe, “The changes in mechanical energy during the giant swing backward on the "
    "horizontal bar”, ISBS Conference Proceedings",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/2319/2182",
    quote="To complete the rotation, the gymnast has to do muscular work to offset these energy losses.",
)
_SKATER = Source(
    cite="Wikipedia, “Swing (seat)”",
    url="https://en.wikipedia.org/wiki/Swing_(seat)",
    quote="the moment of inertia is reduced and the swing gains kinetic energy due to conservation of angular momentum (the same "
    "mechanism that causes a figure skater to spin faster when they tuck their arms and legs closer to their body)",
)

_G = 9.80665
_M, _I0, _IC = 65.4, 98.5, 13.8
_R0 = math.sqrt((_I0 - _IC) / _M)
#: The three gymnasts' speeds in the handstand and at the bottom, m/s, and the greatest forces on the bar, in body weights.
_TOP_MS = (2.290, 1.820, 1.660)
_LOW_MS = (6.400, 6.160, 6.070)
_PEAKS = (4.39, 4.02, 4.63)
_PUSH = 1.92


def _setting(**changed: float) -> dict[str, float | str]:
    return {**asdict(engine.Giant()), "hand": "auto", **changed}


def _figures(**changed: float) -> engine.GiantFigures:
    return engine.figures(engine.Giant(**changed))


def _stops_deg() -> float:
    """The angle at which push and fall are used up by the friction, halved down to between the bottom and the handstand."""
    push = 0.5 * _I0 * (1.0 / _R0) ** 2
    low, high = math.pi, 2 * math.pi
    for _ in range(60):
        middle = (low + high) / 2
        if push + _M * _G * _R0 * (1 - math.cos(middle)) > 120.0 * middle / (2 * math.pi):
            low = middle
        else:
            high = middle
    return math.degrees(low)


def _bent_at_once() -> float:
    """Down, bent, up, stretched: the energy of the turning body after each, from 1 m/s."""
    r1 = _R0 - 0.05
    share = (_M * r1 * r1 + _IC) / _I0
    top = 0.5 * _I0 * (1.0 / _R0) ** 2
    bottom = top + 2 * _M * _G * _R0 - 60.0
    bent = bottom / share
    above = bent - 2 * _M * _G * r1 - 60.0
    return above * share - top


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: sum(_LOW_MS) / 3,
        measured=lambda: _figures(shorten_m=0.0, push_ms=_PUSH).low_ms,
        # Other bodies, another grip, and a loss of 120 J that is assumed.
        tolerance=0.05,
        sources=(_SPEEDS,),
        setting=_setting(shorten_m=0.0, push_ms=_PUSH),
    ),
    Case(
        key="force",
        unit="",
        expected=lambda: sum(_PEAKS) / 3,
        measured=lambda: _figures(shorten_m=0.0, push_ms=_PUSH).peak_weights,
        # As above; the three themselves lie 14 % apart, and the bar's spring is left out.
        tolerance=0.1,
        sources=(_FORCES, _SPEEDS),
        setting=_setting(shorten_m=0.0, push_ms=_PUSH),
    ),
    Case(
        key="fall",
        unit="",
        expected=lambda: 1 + _R0 / _G * ((0.3 / _R0) ** 2 + 4 * _M * _G * _R0 / _I0),
        measured=lambda: _figures(shorten_m=0.0, loss_j=0.0, push_ms=0.3).peak_weights,
        tolerance=1e-9,
        sources=(_BODY,),
        derived=True,
        setting=_setting(shorten_m=0.0, loss_j=0.0, push_ms=0.3),
    ),
    Case(
        key="stops",
        unit="°",
        expected=_stops_deg,
        measured=lambda: _figures(shorten_m=0.0).end_deg,
        # The last quarter of a degree is taken as straight.
        tolerance=1e-6,
        sources=(_LOSS, _BODY),
        derived=True,
        setting=_setting(shorten_m=0.0),
    ),
    Case(
        key="instant",
        unit="J",
        expected=_bent_at_once,
        measured=lambda: _figures().instant_gain_j,
        tolerance=1e-9,
        sources=(_SKATER, _BODY),
        derived=True,
        setting=_setting(),
    ),
)
