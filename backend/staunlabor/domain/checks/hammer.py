"""The hammer without a kick, checked: a solid hammer against restitutions measured on
real ones, the shot that just stills it against the range a patent asks for, and four
results of the blow by hand: the bounce once the shot has landed, the impulse, the time
the face is pressed and the greatest force.

Read: E. Morrison and R. L. Petry, "Energy Losses in Commercial Hammers" (Proceedings of
the Indiana Academy of Science); the patent US 7,134,363 B2 (description); Altair's page
on the hysteretic spring after Walton and Braun; Wikipedia, "Impulse (physics)" and
"Dead-blow hammer". The last is no source of a case: it puts the lower peak force down to
a longer blow, while here only the lighter shell hits first, and presses for a shorter time.
Not read: Walton and Braun's own papers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dead_blow as engine

_HAMMERS = Source(
    cite="E. Morrison, R. L. Petry, “Energy Losses in Commercial Hammers”, Proceedings of the Indiana Academy of "
    "Science, pp. 245–247, table I",
    url="https://journals.indianapolis.iu.edu/index.php/ias/article/download/13311/13348/19720",
    quote="Hammer No. 1 was a high-grade machinist hammer. Hammer No. 2 was a claw hammer purchased as a high-grade "
    "tool. … No. 1 … .9539 … No. 1 … .9405 … No. 2 … .8981 … No. 2 … .8945",
)
_PATENT = Source(
    cite="“Deadblow hammer”, patent US 7,134,363 B2, description",
    url="https://patents.google.com/patent/US7134363B2/en",
    quote="the inserts still move in the first direction within the hollow chamber and impact the front surface of the "
    "hollow chamber, in the first direction. … The quantity of steel pellets 50 used is approximately equal to 25% to "
    "70% of the weight of the hammerhead 12 with 30% to 60% being more preferred.",
)
_IMPULSE = Source(
    cite="Wikipedia, “Impulse (physics)”, Constant mass",
    url="https://en.wikipedia.org/wiki/Impulse_(physics)",
    quote="an impulse may also be regarded as the change in momentum of an object to which a resultant force is applied",
)
_SPRING = Source(
    cite="Altair, EDEM documentation, “Hysteretic Spring Model” (after O. R. Walton and R. L. Braun, 1986)",
    url="https://help.altair.com/edem/topics/creator_tree_physics/the_hysteretic_spring_model_r.htm",
    quote="Subsequent contacts will load along a new loading path with slope, K 1 . Any reloading before separation "
    "follows the slope K 2 until the original loading curve K1 is reached … Where K 1 and K 2 are the loading and "
    "unloading stiffness respectively",
)


def _setting(share: float, gap_m: float, restitution: float, face: str) -> dict[str, float | str]:
    return {"share": share, "gap_m": gap_m, "restitution": restitution, "face": face}


def _blow(setting: dict[str, float | str]) -> engine.BlowFigures:
    return engine.figures(
        engine.Setup(
            float(setting["share"]), float(setting["gap_m"]), float(setting["restitution"]), str(setting["face"])
        )
    )


_CLAW = _setting(0.0, 0.01, 0.8963, "steel")
_MACHINIST = _setting(0.48, 0.01, 0.9472, "steel")
_LITTLE = _setting(0.2, 0.01, 0.6, "steel")
_PLASTIC = _setting(0.0, 0.01, 0.6, "plastic")
_HALF = _setting(0.36, 0.01, 0.6, "steel")

CASES: tuple[Case, ...] = (
    Case(
        key="claw",
        unit="m/s",
        # The two readings' mean, times 5 m/s.
        expected=lambda: 5 * (0.8981 + 0.8945) / 2,
        measured=lambda: _blow(_CLAW).rebound,
        tolerance=1e-9,
        sources=(_HAMMERS,),
        setting=_CLAW,
    ),
    Case(
        key="quiet",
        unit="%",
        # The middle of the preferred 30 to 60 per cent, and as wide as that range.
        expected=lambda: 45.0,
        measured=lambda: 100 * _blow(_MACHINIST).quiet_share,
        tolerance=1 / 3,
        sources=(_PATENT, _HAMMERS),
        setting=_MACHINIST,
    ),
    Case(
        key="late",
        unit="m/s",
        # 0.8 kg up at 3 m/s, 0.2 kg down at 5 m/s, then one kilogram together.
        expected=lambda: 0.8 * 3 - 0.2 * 5,
        measured=lambda: _blow(_LITTLE).rebound,
        tolerance=1e-9,
        sources=(_PATENT,),
        setting=_LITTLE,
        derived=True,
    ),
    Case(
        key="impulse",
        unit="N·s",
        # One kilogram from 5 m/s down to 1.4 m/s up; the engine adds up the force.
        expected=lambda: 1.0 * (5 + 1.4),
        measured=lambda: _blow(_LITTLE).impulse_ns,
        tolerance=1e-9,
        sources=(_IMPULSE,),
        setting=_LITTLE,
    ),
    Case(
        key="contact",
        unit="ms",
        # A quarter swing in, and one out that is shorter by the restitution.
        expected=lambda: 1000 * math.pi / 2 * math.sqrt(1 / 2.0e6) * (1 + 0.6),
        measured=lambda: 1000 * _blow(_PLASTIC).push_s,
        tolerance=1e-9,
        sources=(_SPRING,),
        setting=_PLASTIC,
        derived=True,
    ),
    Case(
        key="peak",
        unit="kN",
        # Only the shell, 0.64 kg, presses at first: √0.64 = 0.8 of the solid head's force.
        expected=lambda: 0.8 * 5 * math.sqrt(5.0e7) / 1000,
        measured=lambda: _blow(_HALF).peak_n / 1000,
        tolerance=1e-9,
        sources=(_SPRING,),
        setting=_HALF,
        derived=True,
    ),
)
