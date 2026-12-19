"""Throwing through prism goggles, checked: the view's shift through
Fernández-Ruiz and Díaz's 30-dioptre prisms at their 2 m, against the prism
dioptre's 1 cm at 1 m; the apex angle of their 10-dioptre prism made thin of
glass, against ``P = 100·tan d`` and ``d = (n − 1)·a``; the miss the thrower
settles at, against van der Kooij et al.'s learning and retention stepped by
hand (derived); and three against measurements: the first throw through Spang
et al.'s ~16° prisms, the first thirty throws after them, and how much of a
miss one throw takes away, against Kitazawa et al.'s ~9 % as Fernández-Ruiz and
Díaz give it.

The task's references were written from memory. Martin et al.'s "Throwing while
looking through prisms I" (*Brain* 119, 1183, 1996) is not open: only its
abstract was read, and it is quoted for what the exhibit shows. Redding and
Wallace's review was not read. Fernández-Ruiz and Díaz (1999), Spang, Wischhusen
and Fahle (2017) and van der Kooij et al. (2015) were read in full at PubMed
Central; Kitazawa et al. (1995) in its abstract.

What is measured is the engine as the page runs it: :func:`figures` for the
goggles' numbers, :func:`throws` without the scatter (the page's expected
curve) for the misses. The expected values are worked by hand here, never by
the engine's closed forms; A = 0.99 and B = 0.11 are the model's, chosen
against Spang et al.'s first thirty throws and their fit's offset, so those two
numbers are no check and none is made of them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import prism_goggles as engine

_URL_PRISM = "https://en.wikipedia.org/wiki/Prism_correction"
_URL_FR = "https://pmc.ncbi.nlm.nih.gov/articles/PMC311278/"
_CITE_FR = "J. Fernández-Ruiz, R. Díaz, “Prism Adaptation and Aftereffect”, Learning & Memory 6, 47–53 (1999)"
_URL_SPANG = "https://doi.org/10.1177/2041669517701458"
_CITE_SPANG = (
    "K. Spang, S. Wischhusen, M. Fahle, “Limited Plasticity of Prismatic Visuomotor Adaptation”, "
    "i-Perception 8(2) (2017)"
)

_DIOPTRE = Source(
    cite="Wikipedia, “Prism correction”, §Measurement",
    url=_URL_PRISM,
    quote="A prism of power 1Δ would produce 1 unit of displacement for an object held 100 units from the prism. "
    "Thus a prism of 1Δ would produce 1 cm visible displacement at 100 cm, or 1 metre. … P = 100 tan d … where P is "
    "the amount of prism correction in prism dioptres, and d is the angle of deviation of the light.",
)
_THIN = Source(
    cite="Wikipedia, “Prism correction”, §Measurement",
    url=_URL_PRISM,
    quote="For a prism with apex angle a and refractive index n, d = (n − 1)a",
)
_FR_SETUP = Source(
    cite=f"{_CITE_FR}, Materials and Methods",
    url=_URL_FR,
    quote="Subjects viewed the target binocularly through 10-, 20-, or 30-diopter Fresnel 3M Press-on plastic lenses "
    "(3M Health Care, Specialties Division, St. Paul, MN). The subjects threw clay balls at a target (a 10 × 10-cm "
    "cross drawn on a large sheet of parcel paper) centered at shoulder level 2 m in front of them.",
)
_FR_AFTER = Source(
    cite=f"{_CITE_FR}, Results",
    url=_URL_FR,
    quote="Figure 3 also shows that the adaptation always had a larger magnitude than the aftereffect, regardless of "
    "the condition tested.",
)
_FR_RATE = Source(
    cite=f"{_CITE_FR}, Discussion",
    url=_URL_FR,
    quote="Kitazawa et al. (1995) demonstrated that in some conditions it is possible to find an error correction "
    "rate within the adaptation process that is an ∼9% decrease of the preceding error.",
)
_KITAZAWA = Source(
    cite="S. Kitazawa, T. Kohno, T. Uka, “Effects of delayed visual information on the rate and amount of prism "
    "adaptation in the human”, J. Neurosci. 15, 7644–7652 (1995), Abstract",
    url="https://doi.org/10.1523/JNEUROSCI.15-11-07644.1995",
    quote="Initially, the subject misreached the target by about the amount of visual displacement (60 mm). Errors "
    "decreased with trials by an amount proportional to the error in the preceding trial.",
)
_KOOIJ_MODEL = Source(
    cite="K. van der Kooij, E. Brenner, R. J. van Beers, J. B. J. Smeets, “Visuomotor adaptation: how forgetting "
    "keeps us conservative”, PLoS One 10(2), e0117901 (2015), Introduction and Methods, eq. 1.a",
    url="https://doi.org/10.1371/journal.pone.0117901",
    quote="In these models, subjects adjust for a fraction (learning fraction) of the previous error on each trial "
    "and retain only a fraction (retention fraction) of what had been learnt from all previous trials. … "
    "[1.a] S1(i+1) = A1 · S1(i) + B1 · e(i) … This way, without forgetting, the asymptotic level of adaptation would "
    "be complete for all three magnification conditions. With forgetting, the asymptotic level of adaptation would be "
    "highest for the largest magnification factor and lowest for the smallest magnification factor, but always "
    "incomplete.",
)
_SPANG_SETUP = Source(
    cite=f"{_CITE_SPANG}, Materials and Methods",
    url=_URL_SPANG,
    quote="Subjects stood upright with their mid-sagittal plane aligned with the target at a viewing distance of "
    "2.0 m … The wedge prisms of high optical quality (Carl Zeiss, Oberkochen, Germany) shifted the visual image "
    "laterally by ∼16° either to the right or left, and subjects immediately experienced a shift in their visual "
    "world when putting on the prism goggles.",
)
_SPANG_FIRST = Source(
    cite=f"{_CITE_SPANG}, Results, and Appendix Table A2 (Tall, 38 subjects: the first throw in PRISM 13.5°, SEM "
    "0.5; the first in POST −10.7°, SEM 0.5)",
    url=_URL_SPANG,
    quote="The initial deviation of the first throw was on average 14.0° or 87.5% of the optical deviation of the "
    "rightward shifting prisms (n = 24) and −12.7° or 80% for the leftward shifting prisms (n = 16). The initial "
    "negative aftereffect of the first throw in the POST condition was −11.0° or 69% (right) and 10° or 63% (left) "
    "of the prism deviation of ∼16°.",
)
_SPANG_BLOCKS = Source(
    cite=f"{_CITE_SPANG}, Appendix Table A4 (T all, 38 subjects; blocks of 30 throws, baseline corrected)",
    url=_URL_SPANG,
    quote="T all Prism_B1 38 5.30 0.45 11.83 .0000 *** Prism_B2 38 2.27 0.38 5.90 .0000 *** Prism_B3 38 1.30 0.28 "
    "4.64 .0000 *** Prism_B4 38 1.05 0.18 5.79 .0000 *** Post_B1 38 −3.48 0.28 −12.56 .0000 ***",
)
_SPANG_FIT = Source(
    cite=f"{_CITE_SPANG}, Appendix Table A3 (T all: PRISM a, b, c, least square; POST a, b, c, least square)",
    url=_URL_SPANG,
    quote="The Parameter c Corresponds to the Remaining Offset After an Infinite Number of Throws or Pointing "
    "Movements … f (x) = a e^(bx) + c … T all 9.74 −0.07 1.33 0.37 −9.07 −0.09 −0.50 0.18",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
#: A prism dioptre: a centimetre at a metre.
_CM_PER_M = 1.0
#: Fernández-Ruiz and Díaz's strongest and weakest prisms and their distance.
_FR_STRONG = 30.0
_FR_WEAK = 10.0
_FR_M = 2.0
#: Spang et al.'s ~16° prisms, in prism dioptres by P = 100·tan d, and their 2.0 m.
_SPANG_DEG = 16.0
_SPANG_DIOPTRES = 100 * math.tan(math.radians(_SPANG_DEG))
_SPANG_M = 2.0
#: Their throws through the prisms before the POST block (T1, T2: 120; T3–T5: 240).
_SPANG_WORN = 120
#: Spang et al.'s measured means: the first throw (Table A2) and throws 1–30 after the prisms (Table A4).
_SPANG_FIRST_DEG = 13.5
_SPANG_POST_B1_DEG = -3.48
#: The ~9 % of Kitazawa et al. as Fernández-Ruiz and Díaz give it.
_KITAZAWA_PERCENT = 9.0
#: The model's learning and retention, as the page states them (the model's own choice).
_LEARN = 0.11
_KEEP = 0.99
#: Glass, taken for the apex angle.
_INDEX = 1.5


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the prisms, the ring's distance, the
    throws with the goggles and then without them; by default the page's."""
    out: dict[str, float | str] = {"dioptres": _FR_STRONG, "distance_m": _FR_M, "on": 0.0, "off": 0.0}
    out.update(values)
    return out


def _settled_by_hand() -> float:
    """Van der Kooij et al.'s one-process rule stepped by hand through the page's
    30-dioptre goggles until nothing changes: ``c ← A·c + B·(s − c)``, the miss ``s − c``."""
    s = math.degrees(math.atan(_FR_STRONG / 100))
    c = 0.0
    for _ in range(3000):
        c = _KEEP * c + _LEARN * (s - c)
    return s - c


def _misses(dioptres: float, on: int, off: int) -> list[float]:
    """The page's expected misses, without the scatter: ``on`` throws through the goggles, then ``off`` without."""
    run = engine.throws(engine.Goggles(dioptres=dioptres, distance_m=_SPANG_M), [True] * on + [False] * off, None)
    return [t.miss_deg for t in run.throws]


def _after_block() -> float:
    """The mean miss of the first thirty throws after 120 through Spang et al.'s prisms."""
    after = _misses(_SPANG_DIOPTRES, _SPANG_WORN, 30)[_SPANG_WORN:]
    return sum(after) / len(after)


def _first_step_percent() -> float:
    """How much of the first throw's miss the second throw has lost, in percent."""
    first, second = _misses(_FR_STRONG, 2, 0)
    return 100 * (first - second) / first


CASES: tuple[Case, ...] = (
    Case(
        key="dioptre",
        unit="cm",
        # 30 prism dioptres: 30 cm at 1 m, so 60 cm at the 2 m of the source's throwers.
        expected=lambda: _FR_STRONG * _CM_PER_M * _FR_M,
        measured=lambda: 100 * engine.figures(engine.Goggles(dioptres=_FR_STRONG, distance_m=_FR_M)).shift_m,
        # L·tan(atan(P/100)) against L·P/100: rounding only.
        tolerance=1e-12,
        sources=(_DIOPTRE, _FR_SETUP),
        setting=_setting(on=1.0),
    ),
    Case(
        key="apex",
        unit="°",
        # d = atan(10/100) = 5.711°, a = d/(1.5 − 1) = 11.42°.
        expected=lambda: math.degrees(math.atan(_FR_WEAK / 100)) / (_INDEX - 1),
        measured=lambda: engine.figures(engine.Goggles(dioptres=_FR_WEAK, distance_m=_FR_M)).apex_deg,
        tolerance=1e-12,
        sources=(_DIOPTRE, _THIN, _FR_SETUP),
        setting=_setting(dioptres=_FR_WEAK),
    ),
    Case(
        key="settle",
        unit="°",
        # 16.70° through 30 dioptres; the rule stepped 3000 times leaves 1.392°, a twelfth.
        expected=_settled_by_hand,
        measured=lambda: engine.figures(engine.Goggles()).settled_deg,
        # 0.88^3000 of the start is left: nothing but rounding.
        tolerance=1e-9,
        sources=(_KOOIJ_MODEL, _SPANG_FIT),
        derived=True,
        setting=_setting(on=60.0),
    ),
    Case(
        key="first",
        unit="°",
        expected=lambda: _SPANG_FIRST_DEG,
        measured=lambda: _misses(_SPANG_DIOPTRES, 1, 0)[0],
        # The model's first throw misses by the whole 16°; the throwers' by 13.5°:
        # they make up at once an eighth (rightward prisms) to a fifth (leftward).
        # A fifth of the measured is allowed.
        tolerance=0.2,
        sources=(_SPANG_FIRST, _SPANG_SETUP, _KITAZAWA),
        setting=_setting(dioptres=_SPANG_DIOPTRES, on=1.0),
    ),
    Case(
        key="after",
        unit="°",
        expected=lambda: _SPANG_POST_B1_DEG,
        measured=_after_block,
        # The model's after-effect is all it learned, −14.67° at the first throw
        # against the throwers' −10.7°; over thirty throws the gap shrinks to 15 %.
        # A fifth is allowed, as for the first throw through the prisms.
        tolerance=0.2,
        sources=(_SPANG_BLOCKS, _SPANG_FIRST, _FR_AFTER),
        setting=_setting(dioptres=_SPANG_DIOPTRES, on=float(_SPANG_WORN), off=30.0),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: _KITAZAWA_PERCENT,
        measured=_first_step_percent,
        # The model takes away 11 % of the first miss with the second throw; the
        # source's "∼9%" is for pointing, "in some conditions": a quarter is allowed.
        tolerance=0.25,
        sources=(_FR_RATE, _KITAZAWA),
        setting=_setting(on=2.0),
    ),
)
