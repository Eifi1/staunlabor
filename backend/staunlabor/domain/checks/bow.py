"""Work laid by, checked: the energy in a recurve bow against the one its owners
measured, the speed of its arrow against the one they timed, the share an arrow
takes along against Meyer's formula, how long the string pushes against what his
microphone heard, and a heavy arrow from a longbow against Kooi's finer computation.

Read: H. O. Meyer, "Applications of Physics to Archery" (arXiv:1511.02250); C. Tuijn
and B. W. Kooi, "The measurement of arrow velocities in the students' laboratory"
(Eur. J. Phys. 13, 127, 1992); of Kooi's thesis (Groningen, 1983) the introduction,
§§2.5, 3.5, 4.8, 4.9 and 4.12. Not read: Klopsteg's and Hickman's own papers, which
all three quote.

The recurve's curve is read off that bow's own figure, so the first case checks the
reading and the area, not a law; its virtual mass is the one of the other bow with
the same kind of string, so the second case is a prediction.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import archery_bow as engine

_CITE_MEYER = "H. O. Meyer, “Applications of Physics to Archery”, arXiv:1511.02250"
_URL_MEYER = "https://arxiv.org/abs/1511.02250"
_CITE_TUIJN = (
    "C. Tuijn, B. W. Kooi, “The measurement of arrow velocities in the students’ laboratory”, "
    "European Journal of Physics 13, 127–134 (1992)"
)
_URL_TUIJN = "https://doi.org/10.1088/0143-0807/13/3/006"
_CITE_KOOI = "B. W. Kooi, “On the Mechanics of the Bow and Arrow”, thesis, University of Groningen, 1983"
_URL_KOOI = "https://www.bio.vu.nl/thb/users/kooi/thesis.pdf"

_AREA = Source(
    cite=f"{_CITE_TUIJN}, §3 and table 1 (bow GH)",
    url=_URL_TUIJN,
    quote="The calculation of the energy, being the area below the force-draw curve, was done with the trapezoid "
    "formula for numerical integration. … GH … Eff. draw [cm] … 42.9 … Eff. Weight [N] … 130 … W [J] … 33.2",
)
_SPEED = Source(
    cite=f"{_CITE_TUIJN}, §3 and table 3 b)",
    url=_URL_TUIJN,
    quote="b) from rack with GH, no stabilizers, arrow mass 18.1 g. … FastFlight 6.45 52.09 (9) 24.7 76.2 … "
    "rW = ½(m + K)v² … K is called virtual mass.",
)
_SHARE = Source(
    cite=f"{_CITE_MEYER}, §3.3.1, Eq. 14",
    url=_URL_MEYER,
    quote="Let us define the efficiency ε of a bow as the fraction of the available stored energy that is transferred "
    "to the arrow. … This remarkably simple expression states that the same bow, used with a heavier arrow, is more "
    "efficient",
)
_TIME = Source(
    cite=f"{_CITE_MEYER}, §4.1",
    url=_URL_MEYER,
    quote="This estimate agrees well with the observed 12 – 14 ms for the duration of the noise of the accelerating "
    "string …",
)
_HEAVY = Source(
    cite=f"{_CITE_KOOI}, §4.9, table 4.13",
    url=_URL_KOOI,
    quote="Table 4.13: Influence of mass of arrow 2ma on the KL bow, q = 0.407 … ma 0.0384 0.07169 0.1538 0.3077 "
    "η 0.505 0.765 0.898 0.931",
)


def _setting(bow: str, force_n: float, draw_m: float, arrow_kg: float) -> dict[str, float | str]:
    return {"bow": bow, "force_n": force_n, "draw_m": draw_m, "arrow_kg": arrow_kg}


_GH = _setting("recurve", 130.0, 0.429, 0.0181)
_MEYERS = _setting("compound", 200.0, 0.48, 0.0206)


def _shot(setting: dict[str, float | str]) -> engine.ShotFigures:
    return engine.figures(
        engine.Setup(
            str(setting["bow"]), float(setting["force_n"]), float(setting["draw_m"]), float(setting["arrow_kg"])
        )
    )


_FORTY = _setting("compound", 200.0, 0.48, 0.04)
_KL = _setting("longbow", 275.0, 0.559, 0.04)

CASES: tuple[Case, ...] = (
    Case(
        key="stored",
        unit="J",
        expected=lambda: 33.2,
        measured=lambda: _shot(_GH).stored_j,
        # The curve is read off a printed figure, and its draw there is a little longer than the table's.
        tolerance=0.03,
        sources=(_AREA,),
        setting=_GH,
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 52.09,
        measured=lambda: _shot(_GH).speed,
        # The virtual mass is the other bow's, 5.8 ± 0.5 g: 1 % of the speed; the energy's 2 % is another 1 %.
        tolerance=0.02,
        sources=(_SPEED,),
        setting=_GH,
    ),
    Case(
        key="share",
        unit="%",
        # 40/(40 + 5) = 8/9.
        expected=lambda: 100 * 40 / (40 + 5),
        measured=lambda: 100 * _shot(_FORTY).share,
        # The same balance by another way.
        tolerance=1e-9,
        sources=(_SHARE,),
        setting=_FORTY,
    ),
    Case(
        key="time",
        unit="ms",
        # The middle of the 12 to 14 ms heard.
        expected=lambda: 13.0,
        measured=lambda: 1000 * _shot(_MEYERS).push_s,
        # The noise tells the time to a millisecond, 8 %; the model's string pushes the arrow to the very end.
        tolerance=0.15,
        sources=(_TIME,),
        setting=_MEYERS,
    ),
    Case(
        key="heavy",
        unit="%",
        expected=lambda: 89.8,
        measured=lambda: 100 * _shot(_KL).share,
        # A fixed virtual mass is the simplification; Kooi's falls as the arrow gets heavier.
        tolerance=0.05,
        sources=(_HEAVY,),
        setting=_KL,
    ),
)
