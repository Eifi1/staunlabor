"""The picture made of echoes, checked: the share of the sound that the step from fat to muscle throws back, against
OpenStax's worked example; that from air, the delay of an echo, the smallest gap told apart and the reach, against a
University of Michigan chapter; and what a gap of air costs there and back, worked out from the table of impedances.

The task named Wikipedia's "Medical ultrasound", "Acoustic impedance" and "Phased array ultrasonics". They hold: 1540
m/s, some 0.5 dB per centimetre and megahertz, the beam swung by delays; the article on impedance has no table of
tissues and no share thrown back, so both are OpenStax's. The task's "click of a few millionths of a second" is too
long: two waves of 5 MHz last 0.4 µs. Radiopaedia refused the reader and HAL and the WHO's library answered with a
check for robots: none of them was read.

There is no route: what is measured is the engine's :func:`figures`, which the browser port
(``simulate/ultrasound.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ultrasound_image as engine

_STAX = "https://openstax.org/books/college-physics-2e/pages/17-7-ultrasound"
_SOCR = "https://socr.umich.edu/BPAD1/BPAD1_notes/BPAD1_Chap03_UltrasoundPhotoacoustic.html"
_SOCR_CITE = "University of Michigan, SOCR, “Biomedical Physics with Applications to Disease”, chapter 3"

_FAT_MUSCLE = Source(
    cite="OpenStax, “College Physics 2e”, 17.7 Ultrasound, example 17.7",
    url=_STAX,
    quote="This result means that only 1.4% of the incident intensity is reflected, with the remaining being "
    "transmitted.",
)
_TABLE = Source(
    cite="OpenStax, “College Physics 2e”, 17.7 Ultrasound, table 17.5 (acoustic impedance, kg/(m²·s))",
    url=_STAX,
    quote="Air … 429 … Water … 1.5 × 10⁶ … Fat … 1.34 × 10⁶ … Muscle (average) … 1.70 × 10⁶",
)
_AIR = Source(
    cite=f"{_SOCR_CITE}, 3.1.3",
    url=_SOCR,
    quote="Soft tissue and air differ enormously in impedance, so R_I ≈ 0.999: essentially all the sound reflects at "
    "a tissue–air interface.",
)
_GOES_ON = Source(
    cite=f"{_SOCR_CITE}, equation 7",
    url=_SOCR,
    quote="T_I = 1 - R_I = \\frac{4 Z_1 Z_2}{(Z_1 + Z_2)^{2}}",
)
_CLOCK = Source(
    cite=f"{_SOCR_CITE}, equation 18",
    url=_SOCR,
    quote="an echo at t = 130 μs corresponds to d = 1540×130×10⁻⁶/2 = 10 cm",
)
_DETAIL = Source(
    cite=f"{_SOCR_CITE}, worked example 3.2",
    url=_SOCR,
    quote="A 2-cycle pulse gives Δ_axial = 2(0.31)/2 = 0.31 mm",
)
_WAVES = Source(
    cite="D. Lieu, “Ultrasound fundamentals and their clinical implications for interventional cytopathologists”, "
    "Cytopathology, 2024",
    url="https://doi.org/10.1111/cyt.13382",
    quote="a short pulse of sound is produced that is only 2–3 waves long rather than continuous. … For geometric "
    "reasons, resolution in the axial plane is ½ × SPL.",
)
_REACH = Source(
    cite=f"{_SOCR_CITE}, worked example 3.2",
    url=_SOCR,
    quote="a 60 dB round-trip budget reaches 60/(2×0.5×5) = 12 cm",
)

#: Table 17.5's impedances, written out again, not taken from the engine.
_WATER_Z, _AIR_Z, _FAT_Z = 1.5e6, 429.0, 1.34e6
_MHZ = 5.0


def _setting(contact: str = "gel", line: int = 60) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {"mhz": _MHZ, "contact": contact, "line": line}


def _shown(contact: str = "gel") -> engine.UltrasoundFigures:
    return engine.figures(engine.Setup(_MHZ, contact))


def _through(z1: float, z2: float) -> float:
    """The share that goes through a boundary, by the second form of the source's equation."""
    return 4 * z1 * z2 / (z1 + z2) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="step",
        unit="%",
        expected=lambda: 1.4,
        measured=lambda: 100 * _shown().step_share,
        # The source's two digits.
        tolerance=5e-3,
        sources=(_FAT_MUSCLE, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="air",
        unit="%",
        expected=lambda: 99.9,
        measured=lambda: 100 * _shown("air").air_share,
        # The source's three digits, and its soft tissue instead of fat.
        tolerance=1e-3,
        sources=(_AIR, _TABLE),
        setting=_setting("air"),
    ),
    Case(
        key="clock",
        unit="µs",
        expected=lambda: 130 * 7.5 / 10,
        measured=lambda: _shown().echo_us,
        # The source rounds 129.87 to 130.
        tolerance=2e-3,
        sources=(_CLOCK,),
        setting=_setting(line=28),
    ),
    Case(
        key="detail",
        unit="mm",
        expected=lambda: 0.31,
        measured=lambda: _shown().detail_mm,
        # The source's two digits: 0.308.
        tolerance=1e-2,
        sources=(_DETAIL, _WAVES),
        setting=_setting(),
    ),
    Case(
        key="reach",
        unit="mm",
        expected=lambda: 120.0,
        measured=lambda: _shown().reach_mm,
        tolerance=1e-9,
        sources=(_REACH,),
        setting=_setting(line=66),
    ),
    Case(
        key="gap",
        unit="dB",
        expected=lambda: -10 * math.log10((_through(_WATER_Z, _AIR_Z) * _through(_AIR_Z, _FAT_Z)) ** 2),
        measured=lambda: _shown("air").skin_db,
        tolerance=1e-9,
        sources=(_GOES_ON, _TABLE),
        setting=_setting("air"),
        derived=True,
    ),
)
