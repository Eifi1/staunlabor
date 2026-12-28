"""A thousand million heartbeats, checked: the pulse law at the mouse and the life law at the elephant against the animals themselves, the
mammals' mean count against Levine's from the energy use (his count of animals, 0.73, is half of ours), the shrew's pulse over man's against Jürgens's; and the blue whale's count and how little the law's
count changes from the shrew to the whale, worked by hand (derived).

What is measured is the engine's :mod:`lifetime_heartbeats`, which the browser port (``simulate/billionbeats.ts``) is held to. The first
four compare with nature or with another's count, and their tolerances are the difference: 6.5 %, 4 %, 44 % and 7.1 %. They are not to be
tightened, and the first two are kind ones: the pulse law gives the elephant 27 beats a minute where 41.5 were measured.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lifetime_heartbeats as engine

_STAHL = Source(
    cite="R. S. He and others, “Allometric scaling of metabolic rate and cardiorespiratory variables in aquatic and terrestrial mammals”, "
    "Physiological Reports 11, e15698, 2023, legend of figure 2",
    url="https://doi.org/10.14814/phy2.15698",
    quote="heart rate terrestrial = 241·body mass−0.25 (Stahl, 1967)",
)
_TABLE = "R. L. Storlund, D. A. S. Rosen and A. W. Trites, “Electrocardiographic Scaling Reveals Differences in Electrocardiogram Interval "
_TABLE += "Durations Between Marine and Terrestrial Mammals”, Frontiers in Physiology 12, 690029, 2021, table S1"
_TABLE_URL = "https://doi.org/10.3389/fphys.2021.690029"
_MOUSE = Source(cite=f"{_TABLE} (mouse, 0.017 kg, awake: HR in bpm)", url=_TABLE_URL, quote="710.0")
_WHALE = Source(cite=f"{_TABLE} (blue whale: HR in bpm)", url=_TABLE_URL, quote="13.0")
_ANAGE = "AnAge, build 15 (Human Ageing Genomic Resources, 2023), column “Maximum longevity (yrs)”"
_ANAGE_URL = "https://genomics.senescence.info/species/dataset.zip"
_ELEPHANT_AGE = Source(cite=f"{_ANAGE}, Loxodonta africana", url=_ANAGE_URL, quote="65")
_WHALE_AGE = Source(cite=f"{_ANAGE}, Balaenoptera musculus", url=_ANAGE_URL, quote="110")
_SPEAKMAN = Source(
    cite="J. R. Speakman, “Body size, energy metabolism and lifespan”, Journal of Experimental Biology 208, 2005, legend of figure 1 (the "
    "text has 0.851 and the mass in grams)",
    url="https://doi.org/10.1242/jeb.01556",
    quote="mammals, logelifespan=0.85+0.209logeMb, F=157.66, P<0.001, r2=0.390",
)
_LEVINE = Source(
    cite="H. J. Levine, “Rest heart rate and life expectancy”, Journal of the American College of Cardiology 30, 1997, abstract",
    url="https://doi.org/10.1016/s0735-1097(97)00246-5",
    quote="These data yield a mean value of 10 x 10(8) heart beats/lifetime",
)
_JUERGENS = Source(
    cite="K. D. Jürgens and others, “Heart and respiratory rates and their significance for convective oxygen transport rates in the smallest "
    "mammal, the Etruscan shrew Suncus etruscus”, Journal of Experimental Biology 199, 1996, abstract",
    url="https://doi.org/10.1242/jeb.199.12.2579",
    quote="the respiratory rate of the shrew is 47 times higher but the heart rate only 12 times higher than in man.",
)
_QUER = Source(
    cite="G. Quer and others, “Inter- and intraindividual variability in daily resting heart rate”, PLoS ONE 15, e0227709, 2020, abstract",
    url="https://doi.org/10.1371/journal.pone.0227709",
    quote="Mean daily RHR was 65 beats per minute (bpm), with a range of 40 to 109 bpm among all individuals.",
)

_WITH_MOUSE = engine.Race("mouse", "bluewhale", 110.0)
_WITH_ELEPHANT = engine.Race("shrew", "elephant", 65.0)
_WITH_MAN = engine.Race("shrew", "human", 122.5)
_PAGE = engine.Race("shrew", "bluewhale", 110.0)

CASES: tuple[Case, ...] = (
    Case(
        key="mouse",
        unit="1/min",
        expected=lambda: 710.0,
        measured=lambda: engine.law(0.017).rate,
        # A real mouse: the law gives 667.
        tolerance=0.065,
        sources=(_STAHL, _MOUSE),
        setting=asdict(_WITH_MOUSE),
    ),
    Case(
        key="elephant",
        unit="a",
        expected=lambda: 65.0,
        measured=lambda: engine.law(6654.0).years,
        # A real record: the law gives 62.5.
        tolerance=0.04,
        sources=(_SPEAKMAN, _ELEPHANT_AGE),
        setting=asdict(_WITH_ELEPHANT),
    ),
    Case(
        key="levine",
        unit="10⁹",
        expected=lambda: 1.0,
        measured=lambda: engine.herd().middle,
        # Other animals and other ages: his count is a round one, "within an order of magnitude".
        tolerance=0.44,
        sources=(_LEVINE,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="twelve",
        unit="",
        expected=lambda: 12.0,
        measured=lambda: engine.figures(_WITH_MAN).rates_apart,
        # Jürgens's man had some 70 beats a minute, Quer's 92 457 people 65.
        tolerance=0.071,
        sources=(_JUERGENS, _QUER),
        setting=asdict(_WITH_MAN),
    ),
    Case(
        key="whale",
        unit="10⁹",
        # 13 a minute · 60 · 24 · 365.25 · 110 years.
        expected=lambda: 13 * 60 * 24 * 365.25 * 110 / 1e9,
        measured=lambda: engine.figures(_PAGE).other.total,
        tolerance=1e-6,
        sources=(_WHALE, _WHALE_AGE),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="cancel",
        unit="",
        # From 2 g to 70 t the mass grows by 3.5·10⁷; −0.25 and +0.209 leave −0.041.
        expected=lambda: math.pow(3.5e7, -0.041),
        measured=lambda: engine.law(70000.0).beats / engine.law(0.002).beats,
        tolerance=1e-6,
        sources=(_STAHL, _SPEAKMAN),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
