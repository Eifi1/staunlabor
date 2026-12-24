"""Two glow sticks, checked: the share of molecules with enough energy at 20 °C and
its near doubling to 30 °C, against Jim Clark's worked example; the maker's rule that
ten degrees more or less double or halve light and duration, down and up from 24 °C;
milk at 4 and at 25 °C, against a published experiment; and the activation energy
itself, against what a school class measured on cooling sticks.

The task's references were written from memory. Shakhashiri's papers (1981, 1983) and
Bindel's and Roser and McCluskey's (1996, 1999) are behind a paywall and were not read:
their values stand as Smith and Kraft report them.

The page draws the browser port (``simulate/glowstick.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import arrhenius_rate as engine

_CLARK = Source(
    cite="J. Clark, “Rate constants and the Arrhenius equation”, chemguide (2002, modified 2013)",
    url="https://www.chemguide.co.uk/physical/basicrates/arrhenius.html",
    quote="Let's assume an activation energy of 50 kJ mol⁻¹. … At 20°C (293 K) the value of the fraction is: "
    "e^(−EA/RT) = e^(−50000/(8.31 × 293)) = 1.21 x 10⁻⁹ … By raising the temperature just a little bit (to 303 K), "
    "this increases: … = 2.38 x 10⁻⁹",
)
_CLARK_RULE = Source(
    cite="J. Clark, “Rate constants and the Arrhenius equation”, chemguide (2002, modified 2013)",
    url="https://www.chemguide.co.uk/physical/basicrates/arrhenius.html",
    quote="This approximation (about the rate of a reaction doubling for a 10 degree rise in temperature) only works "
    "for reactions with activation energies of about 50 kJ mol⁻¹ fairly close to room temperature.",
)
_WIKIPEDIA = Source(
    cite="English Wikipedia, “Arrhenius equation”",
    url="https://en.wikipedia.org/wiki/Arrhenius_equation",
    quote="The exp(−Ea/RT) factor denotes the fraction of molecules with energy greater than or equal to Ea.",
)
_MAKER = Source(
    cite='Tactical Night Vision Company, “Cyalume MILSPEC Chemlights (6")”, product description',
    url="https://tnvc.com/shop/cyalume-milspec-chemlights-6/",
    quote="For example, the same light stick that emits approximately 30 lux … at 15 minutes after activation at 24° C "
    "(75° F) will be half as bright but glow twice as long at 14° C (57° F). At 34° C (93° F), the same light stick "
    "would be twice as bright, but glow half as long.",
)
_CLASS = Source(
    cite="S. M. Smith, A. Kraft, “Chemistry of Lightsticks: Determination of Activation Energy, a Guided Inquiry "
    "Approach”, Chemistry Solutions, American Association of Chemistry Teachers (September 2018)",
    url="https://teachchemistry.org/periodical/issues/september-2018/chemistry-of-lightsticks-determination-of-"
    "activation-energy-a-guided-inquiry-approach",
    quote="Results obtained from lab groups range from 53.0 to 74.0 kJ using light intensity data collected as the "
    "lightstick cooled from approximately 65⁰ to 35⁰ C, with an average value of 58.6 kJ.",
)
_SHAKHASHIRI = Source(
    cite="S. M. Smith, A. Kraft, “Lesson Plan: Determination of Activation Energy in a Lightstick”, American "
    "Association of Chemistry Teachers, p. 3",
    url="https://teach-chemistry.s3.amazonaws.com/2019/07/18/13/17/45/f037f7ce-5037-48c5-89f7-9e0a86bf152b/"
    "lab-determinationactivationenergylightstick.pdf",
    quote="The activation energy of the reaction in various Cyalume lightsticks was reported by Shakhishari as 56.4 kJ "
    "in a range of -5 to 50 °C. This value was obtained using a lightstick emerged in water baths of different "
    "temperatures",
)
_MILK = Source(
    cite="E. Xu, L. Sun, “Heat impact to food’s shelf life - An example of milk”, Journal of Emerging Investigators "
    "5 (2022)",
    url="https://emerginginvestigators.org/articles/22-023/pdf",
    quote="We took an average of Ea (1) and Ea (2) as the reaction activation energy, which is 66.7 kJ/mol. … If we "
    "kept milk at room temperature (25°C) for 53 hours, then its shelf life at 4°C would be shortened by 404 hours "
    "(17 days)",
)


def _setting(left_c: float, right_c: float, energy_kj: float = engine.GLOW_KJ) -> dict[str, float | str]:
    return {"left_c": left_c, "right_c": right_c, "energy_kj": energy_kj}


def _at_snap(left_c: float, right_c: float, energy_kj: float = engine.GLOW_KJ) -> engine.GlowstickFigures:
    return engine.figures(engine.Sticks(left_c, right_c, energy_kj), 0.0)


def _doubling() -> float:
    f = _at_snap(20.0, 30.0, 50.0)
    return f.right.pace / f.left.pace


def _longer() -> float:
    f = _at_snap(14.0, 24.0)
    return f.left.half_min / f.right.half_min


def _brighter() -> float:
    f = _at_snap(24.0, 34.0)
    return f.right.pace / f.left.pace


def _keeps() -> float:
    f = _at_snap(4.0, 25.0, engine.MILK_KJ)
    return f.left.half_min / f.right.half_min


def _slope() -> float:
    f = _at_snap(35.0, 65.0)
    return engine.energy_kj(35.0, f.left.pace, 65.0, f.right.pace)


CASES: tuple[Case, ...] = (
    Case(
        key="share",
        unit="",
        # Of a billion molecules.
        expected=lambda: 1.21,
        measured=lambda: 1e9 * _at_snap(20.0, 30.0, 50.0).left.share,
        # Clark's rounded R and 0 °C: 2 % less than with all their digits.
        tolerance=0.03,
        sources=(_CLARK, _WIKIPEDIA),
        setting=_setting(20.0, 30.0, 50.0),
    ),
    Case(
        key="double",
        unit="",
        expected=lambda: 2.38 / 1.21,
        measured=_doubling,
        tolerance=0.01,
        sources=(_CLARK, _CLARK_RULE),
        setting=_setting(20.0, 30.0, 50.0),
    ),
    Case(
        key="cooler",
        unit="",
        expected=lambda: 2.0,
        measured=_longer,
        # A rule of thumb: the glow stick's own energy gives a little over two.
        tolerance=0.12,
        sources=(_MAKER, _SHAKHASHIRI),
        setting=_setting(14.0, 24.0),
    ),
    Case(
        key="warmer",
        unit="",
        expected=lambda: 2.0,
        measured=_brighter,
        tolerance=0.12,
        sources=(_MAKER, _SHAKHASHIRI),
        setting=_setting(24.0, 34.0),
    ),
    Case(
        key="milk",
        unit="",
        expected=lambda: 404 / 53,
        measured=_keeps,
        tolerance=0.02,
        sources=(_MILK,),
        setting=_setting(4.0, 25.0, engine.MILK_KJ),
    ),
    Case(
        key="school",
        unit="kJ/mol",
        expected=lambda: 58.6,
        measured=_slope,
        # The groups themselves lie from 53.0 to 74.0.
        tolerance=0.05,
        sources=(_CLASS, _SHAKHASHIRI),
        setting=_setting(35.0, 65.0),
    ),
)
