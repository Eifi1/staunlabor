"""Light bounces like a ball, checked: the lengthening at a right angle, against
NIST's value of the electron's Compton wavelength; straight back, against the
number in A. H. Compton's own equation of 1923; the lengthening he measured with
molybdenum's X-rays, and the wavelength he measured of a gamma ray thrown back at
135°; the most an electron can take of a gamma ray of 661.7 keV, against the
formula of the Compton edge; and the electron's angle, from the triangle of the
three momenta (derived).

Read on 2026-12-25. Compton's paper is the scan at the American Institute of
Physics. His equation 1 prints the momentum triangle with ``+ 2`` before the
cosine; his result needs, and has, the minus of the cosine rule. The two measured
cases differ by his measurement: he gives no errors, and got the gamma rays'
wavelengths from how strongly lead swallows them.

The page draws the browser port (``simulate/compton.ts``), held to this engine;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import compton_scattering as engine

_CITE_1923 = (
    "A. H. Compton, “A Quantum Theory of the Scattering of X-Rays by Light Elements”, Physical Review 21 (1923)"
)
_URL_1923 = "https://history.aip.org/exhibits/gap/PDF/compton.pdf"
_URL_WIKI = "https://en.wikipedia.org/wiki/Compton_scattering"
_URL_NIST = "https://physics.nist.gov/cuu/Constants/Table/allascii.txt"

_NIST = Source(
    cite="NIST, Fundamental Physical Constants, complete listing (CODATA 2022)",
    url=_URL_NIST,
    quote="Compton wavelength 2.426 310 235 38 e-12 0.000 000 000 76 e-12 m",
)
_SHIFT = Source(
    cite="Wikipedia, “Compton scattering”, §Description of the phenomenon",
    url=_URL_WIKI,
    quote="The quantity h/(mₑc) is known as the Compton wavelength of the electron; it is equal to 2.43×10⁻¹² m. The "
    "wavelength shift λ′ − λ is at least zero (for θ = 0°) and at most twice the Compton wavelength of the electron "
    "(for θ = 180°).",
)
_NUMBER = Source(
    cite=f"{_CITE_1923}, 494",
    url=_URL_1923,
    quote="If in Eq. (5) we substitute the accepted values of h, m, and c, we obtain λθ = λ0 + 0.0484 sin² ½θ, (31) if λ "
    "is expressed in Angström units.",
)
_GRAPHITE = Source(
    cite=f"{_CITE_1923}, 495",
    url=_URL_1923,
    quote="Thus the Kα line from molybdenum has a wave-length 0.708 A. The wave-length of this line in the scattered beam "
    "is found in these experiments, however, to be 0.730 A. That is, λθ − λ0 = 0.022 A (experiment). But according to "
    "the present theory (Eq. 5), λθ − λ0 = 0.0484 sin² 45° = 0.024 A (theory), which is a very satisfactory agreement.",
)
_GAMMA = Source(
    cite=f"{_CITE_1923}, 496, Table I, “Wave-length of Primary and Scattered γ-rays”",
    url=_URL_1923,
    quote="Primary 0° .076 .017 0.022 A (0.022 A) Scattered 45° .10 .042 .030 0.029 90° .21 .123 .043 0.047 135° .59 "
    ".502 .068 0.063",
)
_EDGE = Source(
    cite="Wikipedia, “Compton edge”, §Background",
    url="https://en.wikipedia.org/wiki/Compton_edge",
    quote="while the maximum energy transfer occurs for θ equal to 180 degrees (backscattering). […] E_ComptonEdge = "
    "E_T(max) = E − E/(1 + 2E/(mₑc²))",
)
_CAESIUM = Source(
    cite="Wikipedia, “Caesium-137”",
    url="https://en.wikipedia.org/wiki/Caesium-137",
    quote="Barium-137m has a half-life of about 153 seconds, its dropping to the ground state usually (85.1% of all "
    "¹³⁷Cs decays) emitting photons having energy 0.6617 MeV.",
)
_REST = Source(
    cite="NIST, Fundamental Physical Constants, complete listing (CODATA 2022)",
    url=_URL_NIST,
    quote="electron mass energy equivalent in MeV 0.510 998 950 69 0.000 000 000 16 MeV",
)
_TRIANGLE = Source(
    cite=f"{_CITE_1923}, 486",
    url=_URL_1923,
    quote="The momentum of the incident ray will be hν0/c, where c is the velocity of light and h is Planck's constant, "
    "and that of the scattered ray is hνθ/c at an angle θ with the initial momentum. The principle of the conservation "
    "of momentum accordingly demands that the momentum of recoil of the scattering electron shall equal the vector "
    "difference between the momenta of these two rays",
)

#: Caesium-137's gamma ray, eV, as a wavelength, pm.
_CAESIUM_EV = 661_700.0
_CAESIUM_PM = engine.HC_EV_PM / _CAESIUM_EV
_REST_EV = 510_998.95069


def _of(wave_pm: float, angle_deg: float) -> engine.ComptonFigures:
    return engine.figures(engine.Bounce(wave_pm, angle_deg))


def _from_the_triangle() -> float:
    """At a right angle the arrows are ``h/λ`` along the way in and ``h/λ'`` across it."""
    return math.degrees(math.atan((1 / (70.8 + 2.42631023538)) / (1 / 70.8)))


def _setting(wave_pm: float, angle_deg: float) -> dict[str, float | str]:
    return {"wave_pm": wave_pm, "angle_deg": angle_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="right",
        unit="pm",
        expected=lambda: 2.42631023538,
        measured=lambda: _of(70.8, 90.0).shift_pm,
        tolerance=1e-9,
        sources=(_NIST, _SHIFT),
        setting=_setting(70.8, 90.0),
    ),
    Case(
        key="back",
        unit="pm",
        expected=lambda: 4.84,
        measured=lambda: _of(550_000.0, 180.0).shift_pm,
        # The constants of 1923, to three digits: today's give 4.853.
        tolerance=0.005,
        sources=(_NUMBER,),
        setting=_setting(550_000.0, 180.0),
    ),
    Case(
        key="graphite",
        unit="pm",
        expected=lambda: 2.2,
        measured=lambda: _of(70.8, 90.0).shift_pm,
        # A measurement, to a tenth of a picometre: the page's 2.43 is a tenth more.
        tolerance=0.12,
        sources=(_GRAPHITE,),
        setting=_setting(70.8, 90.0),
    ),
    Case(
        key="gamma",
        unit="pm",
        expected=lambda: 6.8,
        measured=lambda: _of(2.2, 135.0).out_pm,
        # A measurement: the page's 6.34 is 7 % less.
        tolerance=0.08,
        sources=(_GAMMA,),
        setting=_setting(2.2, 135.0),
    ),
    Case(
        key="edge",
        unit="keV",
        expected=lambda: (_CAESIUM_EV - _CAESIUM_EV / (1 + 2 * _CAESIUM_EV / _REST_EV)) / 1000,
        measured=lambda: _of(_CAESIUM_PM, 180.0).kick_ev / 1000,
        tolerance=1e-8,
        sources=(_EDGE, _CAESIUM, _REST),
        setting=_setting(_CAESIUM_PM, 180.0),
    ),
    Case(
        key="triangle",
        unit="°",
        expected=_from_the_triangle,
        measured=lambda: _of(70.8, 90.0).electron_deg or 0.0,
        tolerance=1e-9,
        sources=(_TRIANGLE, _SHIFT),
        setting=_setting(70.8, 90.0),
        derived=True,
    ),
)
