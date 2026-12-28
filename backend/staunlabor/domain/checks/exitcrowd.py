"""The crowd at a door, checked: the forces D. Helbing, I. Farkas and T. Vicsek print for their crowd of 2000, worked out by hand at a
few settings, and the drill of 2014 whose times the page gives beside the model's.

Read: the paper as its authors' preprint, arXiv:cond-mat/0009448 (the article in *Nature* itself stands behind a paywall and was not
read); A. Garcimartín and others, PED2014, in full; J. M. Pastor and others, arXiv:1507.05110, in full; I. Zuriguel and others,
*Safety Science* 121 (2020), the university's copy, for what a pillar did among 180 soldiers. The paper prints no time as a number, so
no case holds the whole crowd to it: its curve is a drawing, for 200 people in a larger room, and turns at about 1.5 m/s, where this
crowd turns at 2. What a crowd does is tested against the engine's own surveys, which is no check from outside, and the page says whose
result it is.

There is no route: the page steps the browser port (``simulate/exitcrowd.ts``), held to this engine bit for bit by
``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crowd_flow as engine

_PAPER = (
    "D. Helbing, I. Farkas, T. Vicsek, “Simulating Dynamical Features of Escape Panic”, arXiv:cond-mat/0009448 (2000)"
)
_PAPER_URL = "https://arxiv.org/abs/cond-mat/0009448"
_WISH = Source(
    cite=f"{_PAPER}, eq. (1)",
    url=_PAPER_URL,
    quote="Each of N pedestrians i of mass mi likes to move with a certain desired speed vi0 into a certain direction e0i, and "
    "therefore tends to correspondingly adapt his or her actual velocity vi with a certain characteristic time τi.",
)
_PEOPLE = Source(
    cite=f"{_PAPER}, the parameters",
    url=_PAPER_URL,
    quote="With a mass of mi = 80 kg, we represent an average soccer fan. … A reasonable estimate for the acceleration time is "
    "τi = 0.5 s. With Ai = 2 · 10³ N and Bi = 0.08 m one can reflect the distance kept at normal desired velocities",
)
_PAIR = Source(
    cite=f"{_PAPER}, eq. (2)",
    url=_PAPER_URL,
    quote="We describe the psychological tendency of two pedestrians i and j to stay away from each other by a repulsive interaction "
    "force Ai exp[(rij − dij)/Bi] nij, where Ai and Bi are constants. … In this case, we assume two additional forces inspired by "
    "granular interactions, which are essential for understanding the particular effects in panicking crowds: a “body force” "
    "k(rij − dij) nij counteracting body compression and a “sliding friction force”",
)
_STIFF = Source(
    cite=f"{_PAPER}, the parameters",
    url=_PAPER_URL,
    quote="The parameters k = 1.2 · 10⁵ kg s⁻² and κ = 2.4 · 10⁵ kg m⁻¹ s⁻¹ determine the obstruction effects in cases of physical "
    "interactions.",
)
_DRILL = "A. Garcimartín and others, “Experimental evidence of the “Faster Is Slower” effect”, Transportation Research Procedia 2 (2014) 760"
_DRILL_URL = "https://doi.org/10.1016/j.trpro.2014.09.085"
_EACH = Source(
    cite=f"{_DRILL}, §3",
    url=_DRILL_URL,
    quote="In the case of non-competitive egress, we obtain T = 0.32 ± 0.05 seconds per person, while for competitive egress "
    "T = 0.38 ± 0.04 seconds per person. The error given is the confidence interval at 95% as calculated with a bootstrap method.",
)
_STUDENTS = Source(
    cite=f"{_DRILL}, §2",
    url=_DRILL_URL,
    quote="A total of 85 students in the 4th year of the School of Architecture at the University of Navarra volunteered to perform "
    "these exercises.",
)

_SOLDIERS = Source(
    cite="I. Zuriguel and others, “Contact forces and dynamics of pedestrians evacuating a room: The column effect”, Safety Science "
    "121 (2020) 394, §1",
    url="https://doi.org/10.1016/j.ssci.2019.09.014",
    quote="several series of tests were performed in a range of conditions … all of which systematically lead to the same result: "
    "increasing the competitiveness (allowing people to push each other) reduces the flow rate, but placing the obstacle does not "
    "cause a noticeable effect at all (neither beneficial, nor detrimental). Interestingly, by a careful analysis of the third "
    "series of these experiments (with 180 soldiers in highly competitive conditions)",
)


def _pace(pace_m_s: float) -> dict[str, float | str]:
    """What "Set it up" sets: everyone's pace; the page takes the pillar away."""
    return {"pace_m_s": pace_m_s}


CASES: tuple[Case, ...] = (
    Case(
        key="drive",
        unit="N",
        # 80 · 1.5 / 0.5.
        expected=lambda: 240.0,
        measured=lambda: engine.figures(1.5).drive_n,
        # Exact but for rounding.
        tolerance=1e-9,
        sources=(_WISH, _PEOPLE),
        derived=True,
        setting=_pace(1.5),
    ),
    Case(
        key="space",
        unit="m",
        # 2000·e^(−s/0.08) = 80 · 2 / 0.5 = 320, so s = 0.08·ln 6.25.
        expected=lambda: 0.08 * math.log(6.25),
        measured=lambda: engine.figures(2.0).space_m,
        tolerance=1e-9,
        sources=(_PAIR, _PEOPLE),
        derived=True,
        setting=_pace(2.0),
    ),
    Case(
        key="row",
        unit="",
        # 2000 / 640 = 3.125: three are not enough, four are.
        expected=lambda: 4.0,
        measured=lambda: float(engine.figures(4.0).row),
        tolerance=1e-9,
        sources=(_PAIR, _PEOPLE),
        derived=True,
        setting=_pace(4.0),
    ),
    Case(
        key="push",
        unit="N",
        # One centimetre into each other: 2000·e^(1/8) + 1200.
        expected=lambda: 2000 * math.exp(0.125) + 1200,
        measured=lambda: engine.push_n(0.01),
        # The engine's exponential is made of products and holds to six digits.
        tolerance=1e-6,
        sources=(_PAIR, _STIFF, _PEOPLE),
        setting={},
    ),
    Case(
        key="pushing",
        unit="s",
        expected=lambda: 85 * 0.38,
        measured=lambda: engine.drill_s("pushing")[0],
        tolerance=1e-9,
        sources=(_EACH, _STUDENTS),
        derived=True,
        setting={},
    ),
    Case(
        key="more",
        unit="%",
        # 0.38 / 0.32 = 1.1875.
        expected=lambda: 18.75,
        measured=lambda: 100 * (engine.drill_s("pushing")[0] / engine.drill_s("calm")[0] - 1),
        tolerance=1e-9,
        sources=(_EACH, _SOLDIERS),
        derived=True,
        setting={},
    ),
)
