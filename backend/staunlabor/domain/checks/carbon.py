"""How old the man from the ice is, checked: half the carbon-14 against Stuiver and
Polach's 5568 years; the atoms in a milligram of fresh carbon against Wikipedia's 1.2 in
10¹²; the scatter of an accelerator's count against the Alfred Wegener Institute's 1.9 ‰
(derived: their target holds a third more than a fresh sample); the oldest age a
scintillation counter reaches in 20 hours against Zagreb's 52,160 years; one per cent of
fresh carbon in an old sample against Aitken's 4000 years, as Wikipedia quotes him; and the
earliest year for Ötzi against the ETH's 3359 BC.

The task's references were written from memory. Held: the 5700 and 5568 years, the 8033,
the 4550 ± 27, some 13.6 decays a minute and gram. Dropped: "3350–3100 BC" (the ETH wrote
3359 to 3105, today's curve gives 3361 to 3111); the Shroud of Turin (its paper was not
read). Wikipedia's "250 minutes … ± 80 years" for a gram of benzene does not hold as it
stands (8 decays a minute make 2000 counts, ± 180 years; 5 g are needed), so it is not used.
Kutschera's "Radiocarbon dating of the Iceman Ötzi" stood behind a robot check and was not
read. Aitken 1990 is quoted only as Wikipedia quotes him.

What is measured is the engine's own: the counts of the page's seed, its limit, its share
with fresh carbon and its calibrated years.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import radiocarbon as engine

_STUIVER = Source(
    cite="M. Stuiver, H. A. Polach, “Discussion: Reporting of 14C Data”, Radiocarbon 19 (1977) 355–363, §3",
    url="https://doi.org/10.1017/S0033822200003672",
    quote="Ages (yrs) calculated in the above manner (t = -8033 ln ASN/AON) are called conventional radiocarbon ages "
    "(years BP). This term implies: A. the use of the 5568 yr half-life (mean life 8033 y)",
)
_ABUNDANCE = Source(
    cite="Wikipedia, “Carbon-14”",
    url="https://en.wikipedia.org/wiki/Carbon-14",
    quote="carbon-14 (14C), which occurs in trace amounts, making up about 1.2 atoms per 10¹² atoms of carbon in the "
    "atmosphere. … 14C is unstable, with half-life 5700±30 years",
)
_ACTIVITY = Source(
    cite="K. Stenström and others, “A guide to radiocarbon units and calculations”, Lund University, Nuclear Physics "
    "(2011), eq. 16",
    url="https://lucris.lub.lu.se/ws/files/5555659/2173661.pdf",
    quote="The specific activity of this absolute radiocarbon standard (Aabs) has been defined as (see e.g. Mook and "
    "van der Plicht, 1999): Aabs=226 Bq/kg C.",
)
_AWI = Source(
    cite="G. Mollenhauer and others, “Standard operation procedures and performance of the MICADAS radiocarbon "
    "laboratory at Alfred Wegener Institute (AWI), Germany”, Nucl. Instrum. Methods B 496 (2021) 45–51, §3",
    url="https://epic.awi.de/id/eprint/54265/",
    quote="Each graphite target is analyzed typically in 8 runs of 6 min to obtain about 3 × 10⁵ counts of 14C+ ions "
    "for the OxAII standard resulting in a mean analytical precision derived from counting statistics of ± 1.9‰.",
)
_ZAGREB = Source(
    cite="N. Horvatinčić and others, “Measurement of low 14C activities in a liquid scintillation counter in the "
    "Zagreb Radiocarbon Laboratory”, Radiocarbon 46 (2004) 105–116, Table 1",
    url="https://doi.org/10.1017/S0033822200039412",
    quote="[LSC-B:] Amount of carbon m (g) 4.5 … Count rate of background B (cpm) 0.87; Net count rate of standard "
    "(100 pMC) Ameas (cpm) 50.30 … Maximum age Tmax (tmeas = 1200 min) 52,160",
)
_AITKEN = Source(
    cite="Wikipedia, “Radiocarbon dating considerations”, §Contamination (after Aitken 1990, pp. 85–86)",
    url="https://en.wikipedia.org/wiki/Radiocarbon_dating_considerations",
    quote="If a sample that is in fact 17,000 years old is contaminated so that 1% of the sample is actually modern "
    "carbon, it will appear to be 600 years younger; for a sample that is 34,000 years old the same amount of "
    "contamination would cause an error of 4,000 years.",
)
_BONANI = Source(
    cite="G. Bonani and others, “AMS 14C age determinations of tissue, bone and grass samples from the Ötztal Ice "
    "Man”, Radiocarbon 36 (1994) 247–250",
    url="https://doi.org/10.1017/S0033822200040534",
    quote="The mean of all of our measurements is 4550 ± 27 BP. … yields the following ranges and percentages of total "
    "area within the 2 σ confidence level: 3359-3294 BC 33%; 3277-3268 BC 1%; 3239-3105 BC 66%.",
)
_INTCAL = Source(
    cite="P. J. Reimer and others, “The IntCal20 Northern Hemisphere Radiocarbon Age Calibration Curve "
    "(0–55 cal kBP)”, Radiocarbon 62 (2020) 725–757, CC BY 4.0",
    url="https://doi.org/10.1017/RDC.2020.41",
    quote="The entire IntCal20 curve on a calendar grid providing both pointwise means and these predictive "
    "uncertainties is available to download",
)

#: Avogadro's number and carbon's molar mass, g/mol, not taken from the engine.
_AVOGADRO = 6.02214076e23
_CARBON = 12.011
#: Twenty hours of the counter's half hours, and all 48 minutes of the accelerator.
_TWENTY_HOURS = 40
_ALL = engine.STEPS
_OLD = engine.Sample(age=34_000.0, fresh_percent=1.0)


def _scatter() -> float:
    """The page's error for a fresh sample after 48 minutes, years, from its own seed."""
    fresh = engine.Sample(age=0.0)
    r = engine.run(fresh, engine.ATOMS, engine.START_SEED)
    return engine.measure(fresh, engine.ATOMS, r.counts[_ALL], r.blanks[_ALL], _ALL).age_error


def _earliest() -> float:
    found = engine.calibrate(engine.ICEMAN_AGE, engine.ICEMAN_ERROR)
    if found is None:
        raise ValueError("Ötzi's age is on the page's piece of the curve")
    return engine.year_bc(found.spans[0].earliest)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: who, how, and how long it has been counted."""
    out: dict[str, float | str] = {
        "who": "own",
        "method": "atoms",
        "age": 0.0,
        "grams": 4.5,
        "fresh_percent": 0.0,
        "steps": float(_ALL),
        "lab": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="%",
        # By Libby's half-life half is left after 5568 years.
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.share_at(5568.0),
        # 8033 is 5568/ln 2 = 8032.9 rounded to whole years.
        tolerance=1e-4,
        sources=(_STUIVER,),
        setting=_setting(age=5568.0, method="decays"),
    ),
    Case(
        key="atoms",
        unit="10⁶",
        # 1.2·10⁻¹² of the 5.014·10¹⁹ atoms in a milligram: 60.2 million.
        expected=lambda: 1.2e-12 * _AVOGADRO / _CARBON * 1e-3 / 1e6,
        measured=lambda: engine.atoms_in(0.001, 1.0) / 1e6,
        # "About 1.2" has two digits; 226 Bq/kg make it 1.17.
        tolerance=0.05,
        sources=(_ABUNDANCE, _ACTIVITY),
        setting=_setting(),
    ),
    Case(
        key="scatter",
        unit="a",
        # 1.9 ‰ of a target with 1.3407 times a fresh sample's: √1.3407 more for a fresh one, times 8033 years.
        expected=lambda: 8033 * 1.9e-3 * math.sqrt(1.3407),
        measured=_scatter,
        # 1/√300,000 is 1.83 ‰, the source rounds and adds its own.
        tolerance=0.05,
        sources=(_AWI, _STUIVER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="limit",
        unit="a",
        expected=lambda: 52_160.0,
        measured=lambda: engine.oldest(engine.Sample(dead=True), engine.DECAYS, _TWENTY_HOURS),
        # The source rounds to ten years and its factor 1/(2·√2) to four digits.
        tolerance=0.001,
        sources=(_ZAGREB,),
        setting=_setting(who="coal", method="decays", steps=float(_TWENTY_HOURS)),
    ),
    Case(
        key="contamination",
        unit="a",
        expected=lambda: 4000.0,
        measured=lambda: _OLD.age - engine.age_of(engine.share_in(_OLD)),
        # The source's round thousand; 4162 by its own numbers.
        tolerance=0.05,
        sources=(_AITKEN,),
        setting=_setting(age=34_000.0, fresh_percent=1.0),
    ),
    Case(
        key="iceman",
        unit="",
        # The ETH's earliest year, 1994, by the curve of 1993; the page's by that of 2020.
        expected=lambda: 3359.0,
        measured=_earliest,
        # The page reads the curve in steps of ten years.
        tolerance=0.003,
        sources=(_BONANI, _INTCAL),
        setting=_setting(who="iceman", lab=1.0),
    ),
)
