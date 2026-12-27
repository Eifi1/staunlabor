"""The banana's dose, checked: potassium-40's own activity against UNSCEAR's rounded one; a banana with half a gram of
potassium and a person of 70 kg against Wikipedia's becquerels; the year's dose from the body's own potassium against
UNSCEAR's; the dose per becquerel eaten, with the 30 days' stay, against the factor of the US EPA; and the surplus of
one banana that is gone within hours (derived).

The factor stands in the EPA's Federal Guidance Report 11, the 30 days as a half-time in its Report 13; neither was read,
both are as Wikipedia quotes them. The ICRP's
factor is another, 6.2 nSv per becquerel (Publication 119, annex F): the model's 5.1 lies 18 % below it.

There is no time loop to check: the page draws the browser port (``simulate/banana.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import banana_dose as engine

_URL_BED = "https://en.wikipedia.org/wiki/Banana_equivalent_dose"
_URL_K40 = "https://en.wikipedia.org/wiki/Potassium-40"

_BODY = Source(
    cite="UNSCEAR 2008 Report, vol. I, annex B, paragraph 95",
    url="https://www.unscear.org/unscear/uploads/documents/unscear-reports/UNSCEAR_2008_Report_Vol.I-CORR.pdf",
    quote="Potassium is more or less uniformly distributed in the body following intake in foods, and its concentration "
    "in the body is under homeostatic control. For adults, the body content of potassium is about 0.18%, and for "
    "children, about 0.2%. With a natural abundance of 0.0117% for 40K in natural potassium, a specific activity for "
    "40K of 2.6 × 10⁸ Bq/kg and a rounded dose conversion coefficient of 0.003 mSv/a per Bq/kg, the annual equivalent "
    "doses in tissues from 40K in the body are 0.165 and 0.185 mSv for adults and children, respectively.",
)
_LNHB = Source(
    cite="LNE-LNHB/CEA, Table de Radionucléides, K-40 (X. Mougeot et al., Metrologia 63 (2026) 019001)",
    url="https://dx.doi.org/10.1088/1681-7575/ae3733",
    quote="40K is a natural isotope with an isotopic abundance of 0.011668 (8) %. … T1/2 (40K): 1,2522 (27) 10⁹ a",
)
_BANANA = Source(
    cite="Wikipedia, “Banana equivalent dose”, §Source of radioactivity",
    url=_URL_BED,
    quote="the radioactivity of natural potassium is about 31 becquerel/gram (Bq/g), meaning that, in one gram of the "
    "element, about 31 atoms will decay every second. … Since a typical banana contains about half a gram of potassium, "
    "it will have an activity of roughly 15 Bq.",
)
_USDA = Source(
    cite="US Department of Agriculture, FoodData Central, food 173944, “Bananas, raw”",
    url="https://fdc.nal.usda.gov/food-details/173944/nutrients",
    quote="Potassium, K: 358 mg [in 100 g; 45 data points, 308 to 426 mg]",
)
_PERSON = Source(
    cite="Wikipedia, “Potassium-40”, §Contribution to natural radioactivity",
    url=_URL_K40,
    quote="A 70 kg human body contains about 140 g (or 126 g) of potassium, hence about 140g × 0.0117% * (39.96/39.10) "
    "≈ 16.7 mg of 40K; whose decay produces about 3,850 to 4,300 disintegrations per second (becquerel) continuously "
    "throughout the life of an adult person (and proportionally less in children).",
)
_FACTOR = Source(
    cite="Wikipedia, “Banana equivalent dose”, §Source of radioactivity",
    url=_URL_BED,
    quote="According to the US Environmental Protection Agency (EPA), isotopically pure potassium-40 will give a "
    "committed dose equivalent of 5.02 nSv over 50 years per becquerel ingested by an average adult.",
)
_THIRTY = Source(
    cite="Wikipedia, “Banana equivalent dose”, §Criticism",
    url=_URL_BED,
    quote="The EPA conversion factor, on the other hand, is based on the mean time needed for the isotopic mix of "
    "potassium isotopes in the body to return to the natural ratio after being disturbed by the ingestion of pure 40K, "
    "which was assumed by EPA to be 30 days. If the assumed time of residence in the body is reduced by a factor of ten, "
    "for example, the estimated equivalent absorbed dose due to the banana will be reduced in the same proportion.",
)
_HALF_TIME = Source(
    cite="Wikipedia, “Banana equivalent dose”, references: the EPA's Federal Guidance Report 13, page 16, as quoted there",
    url=_URL_BED,
    quote="the biokinetic model for potassium used in this document represents the relatively slow removal of potassium "
    "(biological half-time 30 days) that is estimated to occur for typical intakes of potassium",
)
_ICRP = Source(
    cite="ICRP Publication 119, Compendium of Dose Coefficients (2012), annex F, ingestion, members of the public: K-40, "
    "adult (last column)",
    url="https://www.icrp.org/publication.asp?id=ICRP%20Publication%20119",
    quote="K-40 1.28E9 y 1.0 5.2E−08 1.0 4.2E−08 2.1E−08 1.3E−08 7.6E−09 6.2E−09",
)
_HOURS = Source(
    cite="J. H. Youn, “Gut sensing of potassium intake and its role in potassium homeostasis”, Seminars in Nephrology 33 "
    "(2013) 248",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3748407/",
    quote="during the first 4–6 h after an acute K+ load, only half of the administered dose appears in the urine, "
    "suggesting that extrarenal tissues also play an important role in the disposal of an acute extracellular K+ load",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's meal, and what the case changes."""
    return {"mass_g": 118.0, "count": 1.0, "person_kg": 70.0, "half_h": 5.0, **values}


def _own_bq_per_kg() -> float:
    f = engine.figures(engine.Meal())
    return f.body_bq / (f.body_k40_mg * 1e-6)


def _dose_per_bq() -> float:
    f = engine.figures(engine.Meal(half_h=720.0))
    return f.extra_usv * 1000 / f.plate_bq


CASES: tuple[Case, ...] = (
    Case(
        key="potassium40",
        unit="Bq/kg",
        # The page has 2.64·10⁸.
        expected=lambda: 2.6e8,
        measured=_own_bq_per_kg,
        # The source gives two digits.
        tolerance=0.02,
        sources=(_BODY, _LNHB),
        setting=_setting(),
    ),
    Case(
        key="half_gram",
        unit="Bq",
        # 31 a second and gram, half a gram: 15.5; the page has 15.8 for 140 g of banana, 0.501 g of potassium.
        expected=lambda: 31 * 0.5,
        measured=lambda: engine.figures(engine.Meal(mass_g=140.0)).plate_bq,
        # "About 31" and "about half a gram".
        tolerance=0.03,
        sources=(_BANANA, _USDA),
        setting=_setting(mass_g=140.0),
    ),
    Case(
        key="person",
        unit="Bq",
        # The lower of the two, for 126 g of potassium; the page has 3972.
        expected=lambda: 3850.0,
        measured=lambda: engine.figures(engine.Meal()).body_bq,
        # Older data for half-life and share: 30.6 a second and gram, where the page has 31.5.
        tolerance=0.04,
        sources=(_PERSON, _BODY),
        setting=_setting(),
    ),
    Case(
        key="own_year",
        unit="µSv",
        # The page has 170.2.
        expected=lambda: 165.0,
        measured=lambda: engine.figures(engine.Meal()).own_year_usv,
        # The source rounds the becquerels per kilogram to 55 on the way, the page has 56.7.
        tolerance=0.04,
        sources=(_BODY,),
        setting=_setting(),
    ),
    Case(
        key="thirty_days",
        unit="nSv/Bq",
        # The page has 5.08.
        expected=lambda: 5.02,
        measured=_dose_per_bq,
        # Two models of the body, each with rounded numbers.
        tolerance=0.02,
        sources=(_FACTOR, _HALF_TIME, _THIRTY, _ICRP),
        setting=_setting(half_h=720.0),
    ),
    Case(
        key="hours",
        unit="s",
        # 0.42244 g eaten over the body's 126 g, times 5 h/ln 2: 87.06 s.
        expected=lambda: 118 * 0.00358 / (70_000 * 0.0018) * 5 * 3600 / math.log(2),
        measured=lambda: engine.figures(engine.Meal()).like_own_s,
        # The same quotient by another hand: rounding only.
        tolerance=1e-9,
        sources=(_HOURS, _BODY, _USDA),
        derived=True,
        setting=_setting(),
    ),
)
