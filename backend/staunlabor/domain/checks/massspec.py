"""The scales for atoms, checked: the sodium that A. J. Dempster weighed in 1918 with
1433 V, 0.52 T and a path 10 cm across; what his half-millimetre slits separate; the
place of neon's two lines worked by hand from F. W. Aston's whole numbers (derived);
neon's and chlorine's mean weight against the tables'; and the time a peptide takes
through a straight tube, against Wikipedia's example.

Dempster's own scale read 22.8 where sodium has 22.99: he put that down to his
measurement of the field. The page's geometry gives his 22.8 from his three numbers, which
is what is checked. The expected values are the sources' numbers, or worked from them by
hand; there is no time loop, the page draws the browser port (``simulate/massspec.ts``).
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mass_spectrometer as engine

_CITE_DEMPSTER = "A. J. Dempster, “A New Method of Positive Ray Analysis”, Phys. Rev. 11, 316 (1918)"
_URL_DEMPSTER = "https://zenodo.org/record/2451538"
_CITE_ASTON = "F. W. Aston, “Mass Spectra and Isotopes”, Nobel Lecture, 12 December 1922"
_URL_ASTON = "https://www.nobelprize.org/uploads/2018/06/aston-lecture.pdf"

_SODIUM = Source(
    cite=f"{_CITE_DEMPSTER}, p. 322",
    url=_URL_DEMPSTER,
    quote="both taken while the magnetic field was held constant at 5,200 gauss. The maximum for sodium was obtained "
    "with 1,433 volts and for potassium with 845 volts. The ratio is almost exactly 39 to 23. The curve is drawn with "
    "a slightly corrected magnetic field so as to bring the sodium maximum from 22.8 to 23.00.",
)
_LIMIT = Source(
    cite=f"{_CITE_DEMPSTER}, p. 320",
    url=_URL_DEMPSTER,
    quote="m = eH₀²r²/(2·PD), Δm/m = 2Δr/r = 2Δd/d = 2S/d, where d = 2r. This may be called the limit of resolution … "
    "In the apparatus d = 10 cm., so that for slits ½ mm. wide we should have Δm/m = 1/100.",
)
_NEON = Source(
    cite=f"{_CITE_ASTON}, p. 13",
    url=_URL_ASTON,
    quote="a series of consistent measurements showed that to within about one part in a thousand the atomic weights of "
    "the isotopes composing neon are 20 and 22 respectively. Ten per cent of the latter would bring the mean atomic "
    "weight to the accepted value of 20.20",
)
_NIST_NEON = Source(
    cite="NIST, “Atomic Weights and Isotopic Compositions for Neon”",
    url="https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Ne&ascii=ascii2&isotype=some",
    quote="Mass Number = 20, Relative Atomic Mass = 19.9924401762(17), Isotopic Composition = 0.9048(3) … Mass Number = "
    "22, Relative Atomic Mass = 21.991385114(18), Isotopic Composition = 0.0925(3), Standard Atomic Weight = 20.1797(6)",
)
_NIST_CHLORINE = Source(
    cite="NIST, “Atomic Weights and Isotopic Compositions for Chlorine”",
    url="https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Cl&ascii=ascii2&isotype=some",
    quote="Mass Number = 35, Relative Atomic Mass = 34.968852682(37), Isotopic Composition = 0.7576(10) … Mass Number = "
    "37, Relative Atomic Mass = 36.965902602(55), Isotopic Composition = 0.2424(10), Standard Atomic Weight = "
    "[35.446,35.457]",
)
_TUBE = Source(
    cite="Wikipedia, “Time-of-flight mass spectrometry”, §Theory",
    url="https://en.wikipedia.org/wiki/Time-of-flight_mass_spectrometry",
    quote="Suppose the mass of one tryptic peptide is 1000 daltons (Da). … Suppose the instrument is set to accelerate "
    "the ions in a U = 15,000 volts (15 kilovolt or 15 kV) potential. And suppose the length of the flight tube is 1.5 "
    "meters (typical). … t = 2.788×10⁻⁵ s",
)


def _setting(
    element: str = "neon", volts: float = 1000.0, tesla: float = 0.2, slit_mm: float = 1.0
) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"element": element, "volts": volts, "tesla": tesla, "slit_mm": slit_mm}


#: Dempster's instrument with sodium, and with his slits of half a millimetre.
_DEMPSTER = _setting("sodium", 1433.0, 0.52, 0.5)


def _neon_gap_mm() -> float:
    """Whole numbers and rounded constants, by hand: ``d = 2·√(2mU/e)/B`` for 20 and 22."""
    e_over_u = 1.602177e-19 / 1.660539e-27
    heavy, light = ((2 * n * 1000 / e_over_u) ** 0.5 for n in (22, 20))
    return 2 * (heavy - light) / 0.2 * 1000


CASES: tuple[Case, ...] = (
    Case(
        key="sodium",
        unit="u",
        expected=lambda: 22.8,
        # 1433 V, 5200 gauss, 10 cm across: 22.76.
        measured=lambda: engine.weigh_u(0.10, 1433.0, 0.52),
        # He gives three figures, and the 10 cm as a whole number.
        tolerance=5e-3,
        sources=(_SODIUM, _LIMIT),
        setting=_DEMPSTER,
    ),
    Case(
        key="slit",
        unit="",
        # d/(2S) = 100 mm / (2 · ½ mm).
        expected=lambda: 100.0,
        measured=lambda: engine.figures(engine.Look("sodium", 1433.0, 0.52, 0.5)).resolving,
        # The true sodium lands 10.05 cm away, not 10.
        tolerance=1e-2,
        sources=(_LIMIT,),
        setting=_DEMPSTER,
    ),
    Case(
        key="gap",
        unit="mm",
        # 9.941 mm.
        expected=_neon_gap_mm,
        measured=lambda: engine.figures(engine.Look()).gap_mm or 0.0,
        # The masses are not quite whole numbers.
        tolerance=2e-3,
        sources=(_NEON, _LIMIT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="neon",
        unit="u",
        expected=lambda: 20.1797,
        measured=lambda: engine.figures(engine.Look()).mean_u,
        # The shares have four decimals.
        tolerance=1e-4,
        sources=(_NIST_NEON, _NEON),
        setting=_setting(),
    ),
    Case(
        key="chlorine",
        unit="u",
        # The middle of the range the source gives.
        expected=lambda: (35.446 + 35.457) / 2,
        measured=lambda: engine.figures(engine.Look("chlorine")).mean_u,
        # Half the range: chlorine from different places differs that much.
        tolerance=2e-4,
        sources=(_NIST_CHLORINE,),
        setting=_setting("chlorine"),
    ),
    Case(
        key="tube",
        unit="µs",
        expected=lambda: 27.88,
        measured=lambda: engine.tube_us(1000.0, 15_000.0, 1.5),
        tolerance=1e-3,
        sources=(_TUBE,),
        # The page's own tube is as long; its voltages and atoms are smaller, so nothing is set up.
        setting={},
    ),
)
