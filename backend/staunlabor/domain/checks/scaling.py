"""Why the elephant has thick legs, checked: Haldane's giant, ten times as high,
whose bones carry ten times the load, against the mouse built ten times as
long; Galileo's bone three times as long, how much thicker to do its work
(derived); the measured bones from the mouse to the elephant against Campione
and Evans's equation; a cat a hundred times the mouse against English
Wikipedia's "about 32 times the energy"; Kleiber's least squares through his
own 26 groups against his printed 0.756; and the upright limbs' load from
0.04 to 300 kg against Biewener's "fairly constant".

The task's references were written from memory. Kleiber's paper of 1932
(*Hilgardia* 6, 315) and Alexander et al.'s limb bones of 1979 (*J. Zool.*
189, 305) were not read: both publishers ask for a browser check. Kleiber's own review of 1947 (*Physiological Reviews* 27,
511) took the first's place, read from the Internet Archive's scan, and
Campione and Evans (2012, open access, read through Europe PMC) the second's.
Biewener's papers of 1989 (*Science*, a paywall) and 2005 (*J. Exp. Biol.*, a
browser check) were read as their abstracts only, through Europe PMC.

What is measured is the engine's :mod:`~staunlabor.domain.experiments.body_scaling`,
the numbers the page shows through its port (``simulate/scaling.ts``, held to
the engine by ``engine-cases.json``). The expected values are the sources'
numbers and formulas worked by hand, the mouse written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import body_scaling as engine

_URL_SQUARE = "https://en.wikipedia.org/wiki/Square%E2%80%93cube_law"
_URL_KLEIBER = "https://en.wikipedia.org/wiki/Kleiber%27s_law"
_URL_CAMPIONE = "https://doi.org/10.1186/1741-7007-10-60"
_CAMPIONE = (
    "N. E. Campione, D. C. Evans, “A universal scaling relationship between body mass and proximal limb bone "
    "dimensions in quadrupedal terrestrial tetrapods”, BMC Biology 10 (2012) 60"
)
_KLEIBER_1947 = "M. Kleiber, “Body size and metabolic rate”, Physiological Reviews 27 (1947) 511–541"
_ABSTRACT = "abstract as indexed in PubMed and Europe PMC, which print ∝ as “proportional, variant”"

_HALDANE = Source(
    cite="J. B. S. Haldane, “On Being the Right Size” (1928), the copy English Wikipedia’s “Square–cube law” "
    "cites, p. 1",
    url="https://web.cs.ucla.edu/classes/cs217/RightSize.pdf",
    quote="These monsters were not only ten times as high as Christian, but ten times as wide and ten times as thick, "
    "so that their total weight was a thousand times his, or about eighty to ninety tons. Unfortunately the cross "
    "sections of their bones were only a hundred times those of Christian, so that every square inch of giant bone "
    "had to support ten times the weight borne by a square inch of human bone.",
)
_SQUARE = Source(
    cite="Wikipedia, “Square–cube law”, §Description",
    url=_URL_SQUARE,
    quote="When an object undergoes a proportional increase in size, its new surface area is proportional to the "
    "square of the multiplier and its new volume is proportional to the cube of the multiplier.",
)
_MUSCLE = Source(
    cite="Wikipedia, “Square–cube law”, §Biomechanics",
    url=_URL_SQUARE,
    quote="If an animal were isometrically scaled up by a considerable amount, its relative muscular strength would "
    "be severely reduced, since the cross-section of its muscles would increase by the square of the scaling factor "
    "while its mass would increase by the cube of the scaling factor.",
)
_GALILEO = Source(
    cite="Galileo Galilei, Dialogues Concerning Two New Sciences (1638), Second Day, [169]–[170], tr. H. Crew and "
    "A. de Salvio (1914), Wikisource",
    url="https://en.wikisource.org/wiki/Dialogues_Concerning_Two_New_Sciences/Second_Day",
    quote="To illustrate briefly, I have sketched a bone whose natural length has been increased three times and "
    "whose thickness has been multiplied until, for a correspondingly large animal, it would perform the same "
    "function which the small bone performs for its small animal. From the figures here shown you can see how out of "
    "proportion the enlarged bone appears.",
)
_STRESS_SIMILARITY = Source(
    cite=f"A. A. Biewener, “Biomechanical consequences of scaling”, J. Exp. Biol. 208 (2005) 1665–1676, {_ABSTRACT}",
    url="https://europepmc.org/abstract/MED/15855398",
    quote="Although area:volume scaling predicts that stresses will increase with size, interspecific comparisons of "
    "mammals and birds show that skeletal allometry is modest, with most groups scaling (l proportional, variant "
    "d0.89) closer to geometric similarity (isometry: l proportional, variant d1.0) than to elastic similarity (l "
    "proportional, variant d0.67) or stress similarity (l proportional, variant d0.5).",
)
_EQUATION = Source(
    cite=f"{_CAMPIONE}, §Results and discussion, eq. (1)",
    url=_URL_CAMPIONE,
    quote="Based on our results, we propose the following scaling equation as a robust predictor of body mass in "
    "quadrupedal tetrapods: (1) log BM = 2.749 ⋅ log C_H+F − 1.104 where C_H+F is the sum of humeral and femoral "
    "circumferences needed to estimate body mass. This regression exhibits a very high coefficient of determination "
    "(R² = 0.988), and a mean PPE of 25.6%.",
)
_CONSERVED = Source(
    cite=f"{_CAMPIONE}, Abstract",
    url=_URL_CAMPIONE,
    quote="Remarkably, however, the relationship between proximal (stylopodial) limb bone circumference and body mass "
    "is highly conserved in extant terrestrial mammals and reptiles, in spite of their disparate limb postures, gaits, "
    "and phylogenetic histories.",
)
_MICE = Source(
    cite=f"{_KLEIBER_1947}, table 2, group 1 (Benedict and Lee, 1936), p. 529 (the scan at the Internet Archive)",
    url="https://archive.org/details/sim_physiological-reviews_1947-10_27_4/page/n20/mode/1up",
    quote="1 Mouse Benedict and Lee, 1936 0.021 3.6 … 10 Cat Benedict, 1938 3.00 152",
)
_CAT = Source(
    cite="Wikipedia, “Kleiber's law”, introduction",
    url=_URL_KLEIBER,
    quote="More precisely: using w to denote the mass of the animal in kilograms, then BMR ≈ 70w^3/4 kilocalories per "
    "day, or BMR ≈ 3.4w^3/4 watts. Thus, over the same time span, a cat having a mass 100 times that of a mouse will "
    "consume only about 32 times the energy the mouse uses.",
)
_FIT = Source(
    cite=f"{_KLEIBER_1947}, p. 528 (the scan at the Internet Archive)",
    url="https://archive.org/details/sim_physiological-reviews_1947-10_27_4/page/n19/mode/1up",
    quote="For the 26 comparable results, the method of least squares leads to the following linear regression "
    "equation: log M = 1.83 + 0.756 log W ± 0.05 where M = metabolic rate of animal in kilocalories per day W = body "
    "weight in kilograms. The regression coefficient of 0.756 ± 0.004 indicates that for the 26 results compiled in "
    "our table, the metabolic rate is most nearly proportional to the 0.756 or close to the 3/4 power of body weight.",
)
_TABLE = Source(
    cite=f"{_KLEIBER_1947}, table 2a, p. 529 (the scan at the Internet Archive)",
    url="https://archive.org/details/sim_physiological-reviews_1947-10_27_4/page/n20/mode/1up",
    quote="a. Data used for calculation of regression line … 1 Mouse … 0.021 3.6 … 2 Rat 230–300 days old … 0.282 "
    "28.1 … 26 Cow Benedict and Ritzman, 1935 600 7877",
)
_UPRIGHT = Source(
    cite=f"A. A. Biewener, “Biomechanical consequences of scaling”, J. Exp. Biol. 208 (2005) 1665–1676, {_ABSTRACT}",
    url="https://europepmc.org/abstract/MED/15855398",
    quote="The increase in limb EMA with body weight (proportional, variant W0.25) allows larger mammals to match "
    "changes in bone and muscle area (proportional, variant W0.72-0.80) to changes in muscle force generating "
    "requirements (proportional, variantW0.75), keeping bone and muscle stresses fairly constant across a size range "
    "0.04-300 kg. Above this size, extremely large mammals exhibit more pronounced skeletal allometry and reduced "
    "locomotor ability.",
)
_POSTURE = Source(
    cite="A. A. Biewener, “Scaling body support in mammals: limb posture and muscle mechanics”, Science 245 (1989) "
    "45–48, abstract as indexed in Europe PMC",
    url="https://europepmc.org/abstract/MED/2740914",
    quote="Observations of stresses acting in the limb bones of different sized mammals during strenuous activity, "
    "however, indicate that peak bone stress is independent of size (maintaining a safety factor of between 2 and 4). "
    "It appears that similar peak bone stresses and muscle stresses in large and small mammals are achieved primarily "
    "by a size-dependent change in locomotor limb posture: small animals run with crouched postures, whereas larger "
    "species run more upright.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_MOUSE_KG = 0.021
_HALDANE_TIMES = 10.0
_GALILEO_TIMES = 3.0
_ELEPHANT_KG = 3672.0
_CAMPIONE_SLOPE = 2.749
_CAMPIONE_INTERCEPT = -1.104
_KLEIBER_SLOPE = 0.756
#: Biewener's range, and his smallest area exponent against his muscle force's.
_BIEWENER_KG = (0.04, 300.0)
_AREA_LEAST = 0.72
_FORCE = 0.75


def _circumference(mass_kg: float) -> float:
    """Campione and Evans's eq. (1) turned round: ``C = 10^((log BM + 1.104)/2.749)``,
    the mass taken in grams; the ratio of two circumferences is the same in any unit."""
    return 10 ** ((math.log10(mass_kg * 1000) - _CAMPIONE_INTERCEPT) / _CAMPIONE_SLOPE)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's mouse grown to a mass, its
    build, and the mouse's safety factor of 3."""
    out: dict[str, float | str] = {"mass_kg": _ELEPHANT_KG, "build": "mouse", "safety": 3.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="giant",
        unit="",
        # Ten times as long, a thousand times as heavy on a hundred times the section: 1000/100 = 10.
        expected=lambda: _HALDANE_TIMES**3 / _HALDANE_TIMES**2,
        measured=lambda: engine.figures(engine.Animal(mass_kg=_MOUSE_KG * 1000, build="mouse")).stress,
        # A cube root of a thousand against ten: only the last bits may differ.
        tolerance=1e-12,
        sources=(_HALDANE, _SQUARE, _MUSCLE),
        setting=_setting(mass_kg=_MOUSE_KG * 1000),
    ),
    Case(
        key="galileo",
        unit="",
        # Three times as long, 27 times as heavy: a section 27 times as large, a bone √27 = 5.196 times as thick.
        expected=lambda: math.sqrt(_GALILEO_TIMES**3),
        measured=lambda: engine.figures(engine.Animal(mass_kg=_MOUSE_KG * 27, build="needed")).bone,
        tolerance=1e-12,
        sources=(_GALILEO, _SQUARE, _STRESS_SIMILARITY),
        derived=True,
        setting=_setting(mass_kg=_MOUSE_KG * 27, build="needed"),
    ),
    Case(
        key="bones",
        unit="",
        # C(3,672,000 g)/C(21 g) from eq. (1): 616.2/7.631 = 80.75 times as thick.
        expected=lambda: _circumference(_ELEPHANT_KG) / _circumference(_MOUSE_KG),
        measured=lambda: engine.figures(engine.Animal(mass_kg=_ELEPHANT_KG, build="bones")).bone,
        # The same power by another hand.
        tolerance=1e-9,
        sources=(_EQUATION, _CONSERVED),
        setting=_setting(build="bones"),
    ),
    Case(
        key="cat",
        unit="",
        # 70·(2.1)^(3/4) over 70·(0.021)^(3/4): 100^(3/4) = 31.6, the source's "about 32".
        expected=lambda: (70 * (_MOUSE_KG * 100) ** 0.75) / (70 * _MOUSE_KG**0.75),
        measured=lambda: (
            engine.figures(engine.Animal(mass_kg=_MOUSE_KG * 100)).power_w
            / engine.figures(engine.Animal(mass_kg=_MOUSE_KG)).power_w
        ),
        tolerance=1e-12,
        sources=(_CAT, _MICE),
        setting=_setting(mass_kg=_MOUSE_KG * 100),
    ),
    Case(
        key="fit",
        unit="",
        # Kleiber's printed slope; the page's least squares through his 26 groups gives 0.75592.
        expected=lambda: _KLEIBER_SLOPE,
        measured=lambda: engine.fit()[0],
        # Half of his last printed digit: 0.0005/0.756.
        tolerance=0.0005 / _KLEIBER_SLOPE,
        sources=(_FIT, _TABLE),
        setting=_setting(mass_kg=_MOUSE_KG),
    ),
    Case(
        key="upright",
        unit="",
        # "Fairly constant": 1. Biewener's smallest area exponent allows (7500)^(0.75 − 0.72) = 1.31.
        expected=lambda: 1.0,
        measured=lambda: (
            engine.figures(engine.Animal(mass_kg=_BIEWENER_KG[1], build="upright")).stress
            / engine.figures(engine.Animal(mass_kg=_BIEWENER_KG[0], build="upright")).stress
        ),
        tolerance=(_BIEWENER_KG[1] / _BIEWENER_KG[0]) ** (_FORCE - _AREA_LEAST) - 1,
        sources=(_UPRIGHT, _POSTURE),
        setting=_setting(mass_kg=_BIEWENER_KG[1], build="upright"),
    ),
)
