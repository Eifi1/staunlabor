"""The hand that stands still, checked against Yarrow and others' measurements of 2001 (what seemed a second after a jump of
22° and of 55°, how long the wide jump took) and against Yarrow, Haggard and Rothwell's of 2004 (the excess at four lengths, and
what a faster inner clock would give). Derived: how often a look at a ticking clock shows it.

Both papers were read whole, in the authors' own versions at City Research Online. The model's jump is another source's line, chosen
among those in print because it comes near their jumps, not fitted to them. The 50 ms before the jump are theirs, taken from the same measurements as the two
seconds: those two cases check that one number does for both jumps.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chronostasis as engine

_NATURE = Source(
    cite="K. Yarrow et al., “Illusory perceptions of space and time preserve cross-saccadic perceptual continuity”, "
    "Nature 414 (2001) 302–305, the authors' version, p. 2",
    url="https://openaccess.city.ac.uk/id/eprint/333/",
    quote="subjects thought they had seen the initial digit for 1 s when their gaze had been on the target for only 880 ms "
    "(22º saccade) or 811 ms (55º saccade).",
)
_LASTING = Source(
    cite="K. Yarrow et al., Nature 414 (2001) 302–305, the authors' version, p. 2",
    url="https://openaccess.city.ac.uk/id/eprint/333/",
    quote="Subjects made saccades of either 22 or 55 degrees (lasting on average 72 and 139 ms respectively) to a numerical "
    "counter.",
)
_BACK = Source(
    cite="K. Yarrow et al., Nature 414 (2001) 302–305, the authors' version, p. 2",
    url="https://openaccess.city.ac.uk/id/eprint/333/",
    quote="subjects appeared to extend the time that they thought they had seen the first target back in time to "
    "approximately 50 ms prior to the start of eye movement.",
)
_LINE = Source(
    cite="G. Jayawardena, A. Michalek, S. Jayarathna, “Eye Gaze Metrics and Analysis of AOI for Indexing Working Memory "
    "towards Predicting ADHD”, arXiv:1906.07183 (2019), equation 2, after R. H. S. Carpenter, Movements of the Eyes (1988)",
    url="https://arxiv.org/abs/1906.07183",
    quote="Saccade duration in milliseconds is calculated by Equation. 2 [6]. … t_duration = (2.2 × θ_amplitude + 21)",
)
_LENGTHS = Source(
    cite="K. Yarrow, P. Haggard, J. C. Rothwell, “Action, arousal, and subjective time”, Consciousness and Cognition 13 "
    "(2004) 373–390, the authors' version, p. 13",
    url="https://openaccess.city.ac.uk/id/eprint/330/",
    quote="The model in Figure 4(A) predicts proportional effect sizes (36, 71, 107 and 143 ms) which are a poor match for "
    "the present data (87, 95, 126 and 119 ms respectively).",
)


def _named(look: engine.Look) -> dict[str, float | str]:
    return asdict(look)


_NARROW = engine.Look(first_ms=880.0)
_WIDE = engine.Look(angle_deg=55.0, first_ms=811.0)
_LENGTH = engine.Look(angle_deg=20.0)
_LONGEST = engine.Look(angle_deg=20.0, first_ms=1333.0, next_ms=1333.0)
_CHANCE = engine.Look()

CASES: tuple[Case, ...] = (
    Case(
        key="narrow",
        unit="ms",
        expected=lambda: 880.0,
        measured=lambda: engine.figures(_NARROW).equal_ms,
        tolerance=0.005,
        sources=(_NATURE, _BACK, _LINE),
        setting=_named(_NARROW),
    ),
    Case(
        key="wide",
        unit="ms",
        expected=lambda: 811.0,
        measured=lambda: engine.figures(_WIDE).equal_ms,
        tolerance=0.005,
        sources=(_NATURE, _BACK, _LINE),
        setting=_named(_WIDE),
    ),
    Case(
        key="jump",
        unit="ms",
        expected=lambda: 139.0,
        measured=lambda: engine.figures(_WIDE).jump_ms,
        # Two measurements of different people: 142 against 139.
        tolerance=0.025,
        sources=(_LASTING, _LINE),
        setting=_named(_WIDE),
    ),
    Case(
        key="lengths",
        unit="ms",
        expected=lambda: (87 + 95 + 126 + 119) / 4,
        measured=lambda: engine.figures(_LENGTH).effect_ms,
        # Their jumps of 20° took 57 ms, the line gives 65: that is the whole difference.
        tolerance=0.08,
        sources=(_LENGTHS, _BACK, _LINE),
        setting=_named(_LENGTH),
    ),
    Case(
        key="faster",
        unit="ms",
        expected=lambda: 143.0,
        measured=lambda: engine.faster_ms(1333.0),
        # The source's whole milliseconds: half of one is 0.35 %.
        tolerance=0.0035,
        sources=(_LENGTHS,),
        setting=_named(_LONGEST),
    ),
    Case(
        key="chance",
        unit="",
        # The jump by the line, the 50 ms and the whole second, counted out: looks at every tenth of a millisecond.
        expected=lambda: sum(1000 - k / 10 + 21 + 2.2 * 22 + 50 > 1000 + 1e-9 for k in range(10_000)) / 10_000,
        measured=lambda: engine.figures(_CHANCE).chance,
        tolerance=1e-6,
        sources=(_BACK, _LINE),
        derived=True,
        setting=_named(_CHANCE),
    ),
)
