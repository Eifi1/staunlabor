"""A pinch of salt turns the flame yellow, checked: how much more a flame ten kelvins hotter
shines, against a textbook's four per cent; what one pane of cobalt glass leaves of a lamp's
light, against the measurement of the National Bureau of Standards; the sodium atoms ready to
shine at 2000 K, how many potassium and how many lithium atoms look as bright as one of
sodium's, and what is left of the sodium behind twelve panes, all four worked out by hand from
published tables (derived).

The task's references were written from memory. Wikipedia's "Flame test" gives no wavelength;
its "Pyrotechnic colorant" has the molecules' bands, its "Emission spectrum" none. The lines are
NIST's. A paper on flame tests (Duncan, *J. Chem. Educ.* 2025) gives strontium's and copper's
colour to atoms' lines; Van der Hurk, Hollander and Alkemade measured strontium's red bands in
flames as SrOH's (1974), and the page follows them and Wikipedia's table. The glass' third
decimal is called uncertain by its report.

There is no time loop: the page draws the browser port (``simulate/flamecolour.ts``), held to
this engine by ``engine-cases.json``; what is measured here is the engine's :func:`figures`, the
numbers the page shows, and for the lamp the function they take the glass from.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import flame_colours as engine

_HARVEY = "https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_(Harvey)/"
_EMISSION = f"{_HARVEY}10%3A_Spectroscopic_Methods/10.07%3A_Atomic_Emission_Spectroscopy"
_BOOK = "D. Harvey, Analytical Chemistry 2.1, section 10.7 “Atomic Emission Spectroscopy”, LibreTexts"
_ASD = "A. Kramida, Yu. Ralchenko, J. Reader and the NIST ASD Team, NIST Atomic Spectra Database, Lines"
_LINES = "https://physics.nist.gov/PhysRefData/ASD/lines_form.html"

_FOUR = Source(
    cite=f"{_BOOK}, §Standardizing the Method",
    url=_EMISSION,
    quote="An increase in temperature of 10 K, for example, produces a 4% increase in the fraction of Na atoms in the "
    "3p excited state, an uncertainty in the signal that may limit the use of external standards.",
)
_AT_2500 = Source(
    cite=f"{_BOOK}, §Precision",
    url=_EMISSION,
    quote="For example, in a 2500 K flame a temperature fluctuation of ±2.5 K gives a relative standard deviation of "
    "1% in emission intensity.",
)
_SHARE = Source(
    cite=f"{_BOOK}, equations 10.7.1 and 10.7.2",
    url=_EMISSION,
    quote="The intensity of an atomic emission line, Ie, is proportional to the number of atoms, N*, that populate the "
    "excited state … For many elements at temperatures of less than 5000 K the Boltzmann distribution is approximated "
    "as N* = N(gi/g0) e^(−Ei/kT)",
)
_REPORT = Source(
    cite="National Bureau of Standards Report 3078, Spectral Transmittance of Cobalt Blue Glass (1954), §5",
    url="https://nvlpubs.nist.gov/nistpubs/Legacy/RPT/nbsreport3078.pdf",
    quote="The value of luminous transmittance for a source at 2365°K (C₂ = 14380 micron degrees) derived from the "
    "values of Table 1 by the usual summation procedure is 0.544. Direct measurement of this quantity on the NBS "
    "physical photometer gave a value of 0.543.",
)
_PANE = Source(
    cite="National Bureau of Standards Report 3078, Spectral Transmittance of Cobalt Blue Glass (1954), Table 1",
    url="https://nvlpubs.nist.gov/nistpubs/Legacy/RPT/nbsreport3078.pdf",
    quote="Wavelength in mμ, Transmittance: 400 0.917, 410 .914 … 580 .513, 590 .451 … 740 .917, 750 .919",
)
_SODIUM = Source(
    cite=f"{_ASD}, Na I (wavelengths in air, read 2026-12-24)",
    url=_LINES,
    quote="obs_wl_air(nm), Aki(s^-1), Ek(eV), J_k: 588.995095, 6.16e+07, 2.104429202, 3/2; "
    "589.592424, 6.14e+07, 2.102297177, 1/2",
)
_POTASSIUM = Source(
    cite=f"{_ASD}, K I (wavelengths in air, read 2026-12-24)",
    url=_LINES,
    quote="obs_wl_air(nm), Aki(s^-1), Ek(eV), J_k: 404.4136, 1.15e+06, 3.0649066, 3/2; 404.7208, 1.07e+06, 3.0625810, "
    "1/2; 766.489913, 3.779e+07, 1.6171130092, 3/2; 769.896456, 3.734e+07, 1.60995784350, 1/2",
)
_LITHIUM = Source(
    cite=f"{_ASD}, Li I (wavelengths in air, read 2026-12-24)",
    url=_LINES,
    quote="obs_wl_air(nm), Aki(s^-1), Ek(eV), J_k: 670.776, 3.6891e+07, 1.847860, 3/2; "
    "670.791, 3.6890e+07, 1.847818, 1/2",
)
_EYE = Source(
    cite="CIE 018:2019, the dataset CIE_xyz_1931_2deg",
    url="https://files.cie.co.at/Publications-datasets/CIE_xyz_1931_2deg.csv",
    quote=(
        "400,0.014310000000,0.0003960000000,0.067850010000 … 405,0.023190000000,0.0006400000000,0.110200000000 … "
        "585,0.978600000000,0.8163000000000,0.001400000000 … 590,1.026300000000,0.7570000000000,0.001100000000 … "
        "670,0.087400000000,0.0320000000000,0.000000000000 … 675,0.063600000000,0.0232000000000,0.000000000000 … "
        "765,0.000117413000,0.0000424000000,0.000000000000 … 770,0.000083075270,0.0000300000000,0.000000000000"
    ),
)

#: The sources' numbers, written out again by hand, not taken from the engine: wavelength, A, g and energy.
_K = 1.380649e-23 / 1.602176634e-19
_NA = ((588.995, 6.16e7, 4, 2.104429), (589.592, 6.14e7, 2, 2.102297))
_KALIUM = (
    (404.414, 1.15e6, 4, 3.064907),
    (404.721, 1.07e6, 2, 3.062581),
    (766.490, 3.779e7, 4, 1.617113),
    (769.896, 3.734e7, 2, 1.609958),
)
_LI_RED = ((670.776, 3.6891e7, 4, 1.847860), (670.791, 3.6890e7, 2, 1.847818))
#: The eye's sensitivity at the table's step under each line, and at the next.
_EYE_AT = {
    400: (0.000396, 0.00064),
    585: (0.8163, 0.757),
    670: (0.032, 0.0232),
    765: (4.24e-5, 3e-5),
}
#: One pane at the step of ten under a line, and at the next.
_PANE_AT = {400: (0.917, 0.914), 580: (0.513, 0.451)}


def _between(pair: tuple[float, float], share: float) -> float:
    return pair[0] + share * (pair[1] - pair[0])


def _eye(nm: float) -> float:
    step = int(nm // 5) * 5
    return _between(_EYE_AT[step], (nm - step) / 5)


def _pane(nm: float) -> float:
    if nm > 750:
        return 0.919
    step = int(nm // 10) * 10
    return _between(_PANE_AT[step], (nm - step) / 10)


def _bright(lines: tuple[tuple[float, float, int, float], ...], kelvin: float, panes: int = 0) -> float:
    """``Σ g/2·exp(−E/(k·T))·A·V/λ``, each line through ``panes`` panes."""
    return sum(
        g / 2 * math.exp(-energy / (_K * kelvin)) * a * _eye(nm) / nm * (_pane(nm) ** panes if panes else 1.0)
        for nm, a, g, energy in lines
    )


def _sodium_left() -> float:
    """Potassium with 99 % of the brightness sodium's, twelve panes on: 0.0216."""
    salt = 0.99 * _bright(_NA, 1800.0, 12) / _bright(_NA, 1800.0)
    metal = 0.01 * _bright(_KALIUM, 1800.0, 12) / _bright(_KALIUM, 1800.0)
    return salt / (salt + metal)


def _lamp_through() -> float:
    """What one pane lets through of the brightness of a lamp of 2365 K."""
    steps = zip(colour.WAVELENGTHS_NM, colour.lamp(2365.0), strict=True)
    light = [(float(nm), power * colour.matching(nm)[1]) for nm, power in steps]
    return sum(part for _, part in engine.behind(light, 1)) / sum(part for _, part in light)


def _look(**changes: float | str) -> engine.Look:
    return engine.Look(**changes)  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"metal": "sodium", "sodium": 0.0, "panes": 0.0, "kelvin": 1800.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="warmer",
        unit="",
        # "a 4% increase" for 10 K, in the book's flame of 2500 K.
        expected=lambda: 1.04,
        measured=lambda: (
            engine.figures(_look(metal="sodium", kelvin=2510.0)).excited
            / engine.figures(_look(metal="sodium", kelvin=2500.0)).excited
        ),
        # 1.03967: the source rounds to a whole per cent.
        tolerance=5e-3,
        sources=(_FOUR, _AT_2500),
        setting=_setting(kelvin=2510.0),
    ),
    Case(
        key="lamp",
        unit="",
        # The report's own sum over its table: 0.544.
        expected=lambda: 0.544,
        measured=_lamp_through,
        # 0.54434: the source gives three decimals.
        tolerance=1e-3,
        sources=(_REPORT, _PANE),
        setting=_setting(panes=1.0),
    ),
    Case(
        key="ready",
        unit="",
        # 2·exp(−12.2107) + 1·exp(−12.1983) = 1.4997e-5.
        expected=lambda: 2 * math.exp(-2.104429 / (_K * 2000)) + math.exp(-2.102297 / (_K * 2000)),
        measured=lambda: engine.figures(_look(metal="sodium", kelvin=2000.0)).excited,
        # The same two terms: rounding, and k's last digits.
        tolerance=1e-6,
        sources=(_SHARE, _SODIUM),
        setting=_setting(kelvin=2000.0),
        derived=True,
    ),
    Case(
        key="potassium",
        unit="",
        # 1947 atoms of potassium look as bright as one of sodium.
        expected=lambda: _bright(_NA, 1800.0) / _bright(_KALIUM, 1800.0),
        measured=lambda: engine.figures(_look(metal="potassium", sodium=0.5)).atoms or 0.0,
        # The same sum by another hand.
        tolerance=1e-6,
        sources=(_SHARE, _SODIUM, _POTASSIUM, _EYE),
        setting=_setting(metal="potassium", sodium=0.5),
        derived=True,
    ),
    Case(
        key="lithium",
        unit="",
        # 9.13 atoms of lithium, its red pair alone.
        expected=lambda: _bright(_NA, 1800.0) / _bright(_LI_RED, 1800.0),
        measured=lambda: engine.figures(_look(metal="lithium", sodium=0.5)).atoms or 0.0,
        # The page counts lithium's weak orange line too: 1.1e-4 of its brightness at 1800 K.
        tolerance=2e-4,
        sources=(_SHARE, _SODIUM, _LITHIUM, _EYE),
        setting=_setting(metal="lithium", sodium=0.5),
        derived=True,
    ),
    Case(
        key="glass",
        unit="",
        # 99 % sodium before the glass, 2.16 % behind twelve panes.
        expected=_sodium_left,
        measured=lambda: engine.figures(_look(metal="potassium", sodium=0.99, panes=12)).sodium_behind,
        # The same products by another hand.
        tolerance=1e-6,
        sources=(_PANE, _SODIUM, _POTASSIUM, _EYE),
        setting=_setting(metal="potassium", sodium=0.99, panes=12.0),
        derived=True,
    ),
)
