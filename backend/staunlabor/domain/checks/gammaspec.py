"""The gamma spectrum, checked: potassium's line where a laboratory reads it off its mushrooms; how many pulses keep all of
their quantum's energy against R. L. Heath's measurements for caesium and cobalt; a germanium detector's blur; the edge one bounce
cannot pass and the share of quanta the crystal catches, both worked by hand (derived).

The row named one source, Wikipedia's "Gamma spectroscopy". It carries the ideas (peak, edge, blur) and one doubtful number:
a sodium iodide detector with 7.5 % of blur at 122 keV and 12.5 % at 662, the wrong way round for a blur that grows as the
energy's square root. Heath has 7.5 to 8.5 % at 662 keV, and the page starts there.

Heath's two shares are the engine's real test: nothing in it is fitted to them. It lies above both, by 8 and 10 % of
the value, because it leaves out the losses at the crystal's edge and what is thrown back from the room.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gamma_spectrum as engine

_HEATH_URL = "https://inl.gov/content/uploads/2023/07/naicat.pdf"
_HEATH = "R. L. Heath, “Scintillation Spectrometry, Gamma-Ray Spectrum Catalogue”, 2nd edition, vol. 1 (IDO-16880), reissued by INL"

_MUSHROOMS = Source(
    cite="I. Mirończuk-Chodakowska and others, “Forty Years After Chernobyl”, Toxics 13 (2025) 601, section 2.4",
    url="https://doi.org/10.3390/toxics13070601",
    quote="The 40K and 137Cs contents were determined using characteristic gamma peaks of 1460.8 keV and 661.7 keV, respectively.",
)
_GERMANIUM = Source(
    cite="I. Mirończuk-Chodakowska and others, “Forty Years After Chernobyl”, Toxics 13 (2025) 601, section 2.4",
    url="https://doi.org/10.3390/toxics13070601",
    quote="relative efficiency of 34.8% and resolution of 2.0 keV at 1.332 MeV",
)
_GERMANIUM_FINER = Source(
    cite="I. Mirończuk-Chodakowska and others, “Forty Years After Chernobyl”, Toxics 13 (2025) 601, section 2.2",
    url="https://doi.org/10.3390/toxics13070601",
    quote="Energy resolution: 1.72 keV at 1.33 MeV (60Co) and 0.883 keV at 122 keV (57Co)",
)
_RATIO = Source(
    cite=f"{_HEATH}, p. 22",
    url=_HEATH_URL,
    quote="the quantity P is defined as the fraction of the total number of events in the pulse-height spectrum which appear in the "
    "photopeak (the peak-to-total ratio).",
)
_TABLE_CS = Source(
    cite=f"{_HEATH}, appendix III, table I, “Experimental Peak-to-Total Ratios for 3″ × 3″ NaI Detector”",
    url=_HEATH_URL,
    quote="Cs137 0.6616 [MeV] 0.536 [10 cm source distance, integration] 0.532 [3 cm]",
)
_TABLE_CO = Source(
    cite=f"{_HEATH}, appendix III, table I, “Experimental Peak-to-Total Ratios for 3″ × 3″ NaI Detector”",
    url=_HEATH_URL,
    quote="Co60 1.382 [MeV, as printed; cobalt's line is 1.332] 0.357 [4πβ–γ]",
)
_EDGE = Source(
    cite="Wikipedia, “Compton edge”",
    url="https://en.wikipedia.org/wiki/Compton_edge",
    quote="E_ComptonEdge = E_T(max) = E − E/(1 + 2E/(m_e c²))",
)
_POTASSIUM = Source(
    cite="Laboratoire National Henri Becquerel, table of K-40 (2025)",
    url="https://www.lnhb.fr/nuclides/K-40.lara.txt",
    quote="1460.822 ; 0.006 ; 10.34 ; 0.07 ; g ; Ar-40 ; 1 ; 0 ;",
)
_ATTENUATION = Source(
    cite="J. H. Hubbell, S. M. Seltzer, “X-Ray Mass Attenuation Coefficients”, NIST Standard Reference Database 126, iodine and sodium",
    url="https://physics.nist.gov/PhysRefData/XrayMassCoef/ElemTab/z53.html",
    quote="1.25000E+00 5.111E-02 2.399E-02 1.50000E+00 4.647E-02 2.243E-02",
)
_DENSITY = Source(
    cite="Wikipedia, “Sodium iodide”",
    url="https://en.wikipedia.org/wiki/Sodium_iodide",
    quote="Density = 3.67 g cm−3",
)

_MC2 = 510.99895
_K40 = 1460.822


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "sample": "bolete",
        "crystal": "nai",
        "blur_pct": 7.5,
        "counts": 20000,
        "mark_kev": 661.7,
    }
    out.update(values)
    return out


def _caught() -> float:
    """The share of the quanta towards the crystal's face that do not fly straight through: ``1 − exp(−µ·way)``, evened over
    their directions; ``µ`` from NIST's totals for sodium and iodine by their weights, on logarithms between 1250 and 1500 keV."""
    na, iodine = 22.98976928, 126.90447
    low, high = ((n * na + i * iodine) / (na + iodine) for n, i in ((5.454e-2, 5.111e-2), (4.968e-2, 4.647e-2)))
    mu = 3.67 * low * (high / low) ** (math.log(_K40 / 1250) / math.log(1500 / 1250))
    steps = 4000
    first = 10 / math.hypot(10, 3.81)
    total = 0.0
    for k in range(steps):
        cos = first + (1 - first) * (k + 0.5) / steps
        sin = math.sqrt(1 - cos * cos)
        # Out through the back, or before that through the side; in at 10 cm from the sample.
        way = min(7.62 / cos, 3.81 / sin - 10 / cos)
        total += 1 - math.exp(-mu * way)
    return 100 * total / steps


CASES: tuple[Case, ...] = (
    Case(
        key="potassium",
        unit="keV",
        expected=lambda: 1460.8,
        # The mark is set where the bolete's right peak stands: the line found there.
        measured=lambda: engine.figures(engine.Look(mark_kev=1461.0)).line_kev or 0.0,
        # The source's last digit is 0.1 keV.
        tolerance=5e-5,
        sources=(_MUSHROOMS,),
        setting=_setting(mark_kev=1461.0),
    ),
    Case(
        key="caesium_whole",
        unit="%",
        expected=lambda: 53.6,
        measured=lambda: 100 * (engine.figures(engine.Look()).whole_share or 0.0),
        # The page's 57.7: no loss of electrons at the crystal's edge, nothing thrown back from around it.
        tolerance=0.09,
        sources=(_TABLE_CS, _RATIO),
        setting=_setting(),
    ),
    Case(
        key="cobalt_whole",
        unit="%",
        expected=lambda: 35.7,
        measured=lambda: 100 * (engine.figures(engine.Look("cobalt", mark_kev=1332.5)).whole_share or 0.0),
        # The page's 39.2: as with caesium, and the faster electrons get lost more easily.
        tolerance=0.12,
        sources=(_TABLE_CO, _RATIO),
        setting=_setting(sample="cobalt", mark_kev=1332.5),
    ),
    Case(
        key="germanium",
        unit="keV",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Look("cobalt", "germanium", 0.21, mark_kev=1332.5)).width_kev,
        # The page's 1.97 keV. The article has 1.72 keV for the same detector in another section, 14 % less: both are let in.
        tolerance=0.15,
        sources=(_GERMANIUM, _GERMANIUM_FINER),
        setting=_setting(sample="cobalt", crystal="germanium", blur_pct=0.21, mark_kev=1332.5),
    ),
    Case(
        key="edge",
        unit="keV",
        # 1460.822 − 1460.822/(1 + 2·1460.822/510.99895) = 1243.36.
        expected=lambda: _K40 - _K40 / (1 + 2 * _K40 / _MC2),
        measured=lambda: engine.figures(engine.Look("banana", mark_kev=1460.8)).edge_kev or 0.0,
        tolerance=1e-9,
        sources=(_EDGE, _POTASSIUM),
        derived=True,
        setting=_setting(sample="banana", mark_kev=1460.8),
    ),
    Case(
        key="caught",
        unit="%",
        # An integral over the directions against 20 000 pulses drawn by chance.
        expected=_caught,
        measured=lambda: 100 * engine.figures(engine.Look("banana", mark_kev=1460.8)).caught_share,
        # Chance alone scatters the drawn share by 0.5 % of itself; NIST's total also has the bending without loss, 1 %.
        tolerance=0.02,
        sources=(_ATTENUATION, _POTASSIUM, _DENSITY),
        derived=True,
        setting=_setting(sample="banana", mark_kev=1460.8),
    ),
)
