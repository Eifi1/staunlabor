"""A gram more or less, checked: the model's right answers against DeWind and Brannon's equation 1 worked
out by hand and against what their subjects managed on their hardest pair of lines; the light weight of
Hiramatsu's lifting study, told rightly 85 times in 100 at 29 % more; Weber's own 5 g on 100 g, which
become 10 g on 200; Fechner's logarithm against the engine's steps, counted one by one (derived); and
Levitt's rule, which hovers at 70.7 % right, against drawn runs.

Read on 2026-12-24: English Wikipedia's "Weber–Fechner law", DeWind and Brannon 2012 and Hiramatsu et al.
2015 at Europe PMC, and Levitt 1971 as reprinted in an MIT course's laboratory sheet. What is measured is
the engine's chance, its solved threshold, its ladder and its staircase, never the formula it is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import just_noticeable as engine

_DEWIND = Source(
    cite="N. K. DeWind, E. M. Brannon, “Malleability of the approximate number system: effects of feedback and "
    "training”, Frontiers in Human Neuroscience 6 (2012) 68, Modeling, equation 1",
    url="https://doi.org/10.3389/fnhum.2012.00068",
    quote="Error rate = ½·erfc((n₁ − n₂)/(√2·w·√(n₁² + n₂²))) (1) Where n1 is the numerosity of the larger set, n2 is "
    "the numerosity of the smaller set, w is the measure of variance in the internal representation, and erfc is the "
    "complementary error function.",
)
_DEWIND_LINES = Source(
    cite="N. K. DeWind, E. M. Brannon, “Malleability of the approximate number system: effects of feedback and "
    "training”, Frontiers in Human Neuroscience 6 (2012) 68, Results",
    url="https://doi.org/10.3389/fnhum.2012.00068",
    quote="Overall, line length w scores (mean = 0.07, SD = 0.02) were much lower than number w scores … the most "
    "difficult 11:12 ratio line length comparison (mean accuracy 80.1%, SD = 10.6% and 84.6%, SD = 10.4% during "
    "sessions 1 and 6 respectively).",
)
_HIRAMATSU = Source(
    cite="Y. Hiramatsu, D. Kimura, K. Kadota, T. Ito, H. Kinoshita, “Control of Precision Grip Force in Lifting and "
    "Holding of Low-Mass Objects”, PLoS ONE 10 (2015) e0138506, Methods and Results",
    url="https://doi.org/10.1371/journal.pone.0138506",
    quote="… JND defined as the stimulus magnitude of the comparison at which the proportion of correctly discriminated "
    "heavier test objects equal to 0.85 … For both surfaces, the JND corresponded to a Weber fraction value of 0.06 (6% of the standard mass) for the "
    "112-g test set. The JND was clearly elevated with a decrease in test mass, reaching 0.29 (29% of the standard "
    "mass) for the 10-g set",
)
_WEBER = Source(
    cite="Wikipedia, “Weber–Fechner law”, §Weight perception",
    url="https://en.wikipedia.org/wiki/Weber%E2%80%93Fechner_law",
    quote="Thus, if the weight of 105 g can (only just) be distinguished from that of 100 g, the JND (or differential "
    "threshold) is 5 g. If the mass is doubled, the differential threshold also doubles to 10 g, so that 210 g can be "
    "distinguished from 200 g.",
)
_FECHNER = Source(
    cite="Wikipedia, “Weber–Fechner law”, §Weber contrast",
    url="https://en.wikipedia.org/wiki/Weber%E2%80%93Fechner_law",
    quote="Starting at some base stimulus, S₀, and changing it to S, the total change in perception is "
    "p(S) − p(S₀) = α∫dS′/S′ = ln(S/S₀)^α.",
)
_LEVITT = Source(
    cite="H. Levitt, “Transformed Up-Down Methods in Psychoacoustics”, Journal of the Acoustical Society of America 49 "
    "(1971) 467–477, reprinted in MIT OpenCourseWare 6.551J, Lab 2",
    url="https://ocw.mit.edu/courses/6-551j-acoustics-of-speech-and-hearing-fall-2004/"
    "274879787d96e80fe37b5b0d28d6b872_lab_2.pdf",
    quote="The strategy therefore converges on that value of X at which [P(X)]² = 0.5, i.e., P(X) = 0.707.",
)

#: The page's start; the lines' spread on 100 and 120 and on 11 to 12, with no constant part.
_START = engine.Hand()
_FIFTH = engine.Hand(weight_g=100.0, more_g=20.0, spread=0.07, floor_g=0.0)
_HARDEST = engine.Hand(weight_g=110.0, more_g=10.0, spread=0.07, floor_g=0.0)
#: The study's light weight with 29 % more.
_LIGHT = engine.Hand(weight_g=10.0, more_g=2.9)
#: A hand that just notices 5 g on 100 g, holding 200 g; and one without the constant part.
_DOUBLED = engine.Hand(weight_g=200.0, more_g=10.0, spread=0.051, floor_g=0.0)
_PURE = engine.Hand(floor_g=0.0)

#: Long runs of the staircase, their second halves counted.
_RUNS = 50
_PAIRS = 200


def _setting(h: engine.Hand) -> dict[str, float | str]:
    return {"weight_g": h.weight_g, "more_g": h.more_g, "spread": h.spread, "floor_g": h.floor_g}


def _right_pct(h: engine.Hand) -> float:
    return 100 * engine.figures(h).right


def _hovers() -> float:
    late = [a.right for seed in range(_RUNS) for a in engine.take(engine.LINE_SPREAD, seed, _PAIRS)[_PAIRS // 2 :]]
    return 100 * sum(late) / len(late)


CASES: tuple[Case, ...] = (
    Case(
        key="equation",
        unit="%",
        expected=lambda: 100 * (1 - math.erfc(20 / (math.sqrt(2) * 0.07 * math.sqrt(120**2 + 100**2))) / 2),
        measured=lambda: _right_pct(_FIFTH),
        tolerance=1e-6,
        sources=(_DEWIND,),
        setting=_setting(_FIFTH),
    ),
    Case(
        key="lines",
        unit="%",
        expected=lambda: 80.1,
        measured=lambda: _right_pct(_HARDEST),
        tolerance=0.05,
        sources=(_DEWIND_LINES,),
        setting=_setting(_HARDEST),
    ),
    Case(
        key="light",
        unit="%",
        expected=lambda: 85.0,
        measured=lambda: _right_pct(_LIGHT),
        tolerance=0.01,
        sources=(_HIRAMATSU,),
        setting=_setting(_LIGHT),
    ),
    Case(
        key="doubled",
        unit="g",
        expected=lambda: 2 * 5.0,
        measured=lambda: engine.figures(_DOUBLED).noticeable_g,
        tolerance=0.01,
        sources=(_WEBER,),
        setting=_setting(_DOUBLED),
    ),
    Case(
        key="steps",
        unit="",
        # One step multiplies by 1 + k, k from the small-step formula: z·√2·w, z = 0.6745.
        expected=lambda: math.log(10) / math.log(1 + 0.6745 * math.sqrt(2) * 0.036),
        measured=lambda: float(engine.figures(_PURE).tenfold),
        tolerance=0.03,
        sources=(_FECHNER,),
        setting=_setting(_PURE),
        derived=True,
    ),
    Case(
        key="stairs",
        unit="%",
        expected=lambda: 100 * math.sqrt(0.5),
        measured=_hovers,
        tolerance=0.02,
        sources=(_LEVITT,),
        setting=_setting(_START),
    ),
)
