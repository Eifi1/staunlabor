"""No cushion in the woodpecker's head, checked: the hole, the deceleration and the speed a cushioned head would need, each
against the study's own simulation; the pressure in the black woodpecker's brain at the hardest blow filmed; the
deceleration a brain a seventh as long as ours would bear, against its author's round figure (all sourced); and that a
cushioned head with the same hole is slowed as hard as a stiff one (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import woodpecker_head as engine

_STUDY = "https://doi.org/10.1016/j.cub.2022.05.052"
_CITE = "S. Van Wassenbergh et al., “Woodpeckers minimize cranial absorption of shocks”, Current Biology 32, 3189–3194 (2022)"
_WOOD = Source(
    cite=f"{_CITE}, Method details",
    url=_STUDY,
    quote="This constant was fine-tuned to achieve a realistic peak deceleration of 1.7 10³ m s⁻², and a realistic "
    "deceleration duration of 3.7 ms (Figure S2) by setting it to 13000 N m⁻¹.",
)
_SPEED = Source(
    cite=f"{_CITE}, Method details",
    url=_STUDY,
    quote="The modeled impact with the wood was set to start at the time the head reached 3.8 m s⁻¹, the overall mean "
    "impact velocity measured in our study for D. martius.",
)
_HOLE = Source(cite=f"{_CITE}, figure 3C", url=_STUDY, quote="wood penetration = 9.05 mm")
_CUSHION = Source(
    cite=f"{_CITE}, figure 3",
    url=_STUDY,
    quote="cases c1 (purple; maximal stiffness, velocity at impact 3.80 m s⁻¹) and c2 (pink; stiffness 20,000 N m⁻¹, "
    "velocity at impact 4.83 m s⁻¹)",
)
_NO_BENEFIT = Source(
    cite=f"{_CITE}, Results",
    url=_STUDY,
    quote="when shock-absorbing heads were impacting trees at increased velocities to equalize pecking performance, there "
    "was no benefit in terms of brain protection provided by a reduction in the braincase’s deceleration",
)
_PRESSURE = Source(
    cite=f"{_CITE}, Results",
    url=_STUDY,
    quote="Even at the highest deceleration observed, woodpeckers D. martius, D. pileatus, and D. major would, respectively, "
    "experience only 60%, 39%, and 50% of this pressure",
)
_HARDEST = Source(cite=f"{_CITE}, figure 4B", url=_STUDY, quote="D. martius: 3697 m s⁻²")
_SEVENTH = Source(
    cite="S. Van Wassenbergh and M. Mielke, “Why woodpeckers don’t get concussions”, Physics Today 77 (1), 2024",
    url="https://physicstoday.aip.org/quick-study/why-woodpeckers-dont-get-concussions",
    quote="And thus the woodpecker’s deceleration threshold for concussions equivalent to the human’s threshold would be "
    "7 × 135 g, or about 1000 g.",
)

_PAGE = engine.Peck()
#: 20 kN/m are 5 mm for 100 N.
_SOFT = engine.Peck(give_mm=5.0)
_SOFT_FASTER = engine.Peck(speed_ms=3.8 * math.sqrt(1 + 13 / 20), give_mm=5.0)
#: With the page's wood 8.7 m/s are stopped with the 3697 m/s² of the hardest blow.
_HARD = engine.Peck(speed_ms=8.7)
#: A seventh of 151 mm.
_SHORT = engine.Peck(brain_mm=21.6)

CASES: tuple[Case, ...] = (
    Case(
        key="hole",
        unit="mm",
        expected=lambda: 9.05,
        measured=lambda: engine.outcome(_PAGE).depth_mm,
        # The study's head has a neck that turns and is pushed on.
        tolerance=0.02,
        sources=(_HOLE, _WOOD, _SPEED),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="slowing",
        unit="m/s²",
        expected=lambda: 1700.0,
        measured=lambda: engine.outcome(_PAGE).slowing,
        # One mass for head, neck and push: 5 % below, and the source gives two digits.
        tolerance=0.06,
        sources=(_WOOD, _SPEED),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="cushion",
        unit="m/s",
        expected=lambda: 4.83,
        measured=lambda: engine.outcome(_SOFT).as_deep_ms,
        # The study's beak has a mass of its own.
        tolerance=0.02,
        sources=(_CUSHION,),
        setting=dict(asdict(_SOFT)),
    ),
    Case(
        key="hardest",
        unit="",
        expected=lambda: 0.60,
        measured=lambda: engine.outcome(_HARD).share,
        # The source gives whole per cents; 8.7 m/s and 33 mm are rounded too.
        tolerance=0.02,
        sources=(_PRESSURE, _HARDEST),
        setting=dict(asdict(_HARD)),
    ),
    Case(
        key="seventh",
        unit="g",
        expected=lambda: 1000.0,
        measured=lambda: engine.tolerable_g(_SHORT.brain_mm),
        # The source rounds 7 · 135 = 945 to "about 1000".
        tolerance=0.06,
        sources=(_SEVENTH,),
        setting=dict(asdict(_SHORT)),
    ),
    Case(
        key="same",
        unit="m/s²",
        expected=lambda: 3.8 * math.sqrt(13000 / 0.072),
        measured=lambda: engine.outcome(_SOFT_FASTER).slowing,
        tolerance=1e-9,
        sources=(_NO_BENEFIT, _WOOD),
        setting=dict(asdict(_SOFT_FASTER)),
        derived=True,
    ),
)
