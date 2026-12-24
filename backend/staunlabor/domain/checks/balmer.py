"""Hydrogen's lines and the sun's, checked: the red line, the first line in the
ultraviolet and the energy that lets the electron go, against the NIST Atomic Spectra
Database; where the visible series closes, against the one number of Balmer's note of
1885; sodium's two lines in the sun, counted by hand in two tables; and sodium beside
helium through a coarse spectroscope, counted by hand (derived).

The references of the task were written from memory. The four wavelengths hold as
NIST's measured values in air (656.279, 486.135, 434.0472, 410.1734 nm). The bare
formula misses the measured lines by a hundred-thousandth (0.009 nm at the red one):
it knows nothing of the lines' splitting and of relativity, and the tolerances say so.
Balmer's paper was read in the translation of Boorse and Motz as Carmen Giunta has it
online, not in the *Annalen*.

There is no time loop: the page draws the browser port (``simulate/balmer.ts``), held
to this engine by ``engine-cases.json``; what is measured here is the engine's
:func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hydrogen_lines as engine

_ASD = "A. Kramida, Yu. Ralchenko, J. Reader and the NIST ASD Team, NIST Atomic Spectra Database"
_LINES = "https://physics.nist.gov/PhysRefData/ASD/lines_form.html"
_WIKI = "https://en.wikipedia.org/wiki/"

_RED = Source(
    cite=f"{_ASD}, Lines, H I, 370–1100 nm (observed and calculated wavelengths in air, read 2026-12-23)",
    url=_LINES,
    quote="obs_wl_air(nm) 656.279, ritz_wl_air(nm) 656.2819, intens 500000, Ei(eV) 10.1988358, Ek(eV) 12.0875052, "
    "conf_i 2, conf_k 3",
)
_FORMULA = Source(
    cite="Wikipedia, “Balmer series”, §Balmer's formula",
    url=f"{_WIKI}Balmer_series",
    quote="1/λ = 4/B (1/2² − 1/n²) = R_H (1/2² − 1/n²) for n = 3, 4, 5, … where λ is the wavelength of the "
    "absorbed/emitted light and R_H is the Rydberg constant for hydrogen.",
)
_AIR = Source(
    cite="NIST Atomic Spectra Database, Lines Help, “Conversion between air and vacuum wavelengths”",
    url="https://physics.nist.gov/PhysRefData/ASD/Html/lineshelp.html",
    quote="In air, it is decreased by the refractive index n: λair = λvac / n. In ASD, the index of refraction of air "
    "is derived from the five-parameter formula given by E.R. Peck and K. Reeder, J. Opt. Soc. Am. 62, 958 (1972).",
)
_BALMER = Source(
    cite="J. J. Balmer, “Note on the Spectral Lines of Hydrogen”, Annalen der Physik und Chemie 25, 80–85 (1885), "
    "translated by H. A. Boorse and L. Motz, with C. Giunta's additions",
    url="https://web.lemoyne.edu/~giunta/balmer.html",
    quote="The common factor in this formula, as it has been deduced from Ångström's measurements, is "
    "h = 3645.6 (mm/10⁷). … it follows that these spectral lines on the ultraviolet sides approach the wavelength "
    "3645.6 in a more closely packed series, but they can never pass this limiting value",
)
_LYMAN = Source(
    cite=f"{_ASD}, Lines, H I, 121–122 nm (wavelengths in vacuum, read 2026-12-23)",
    url=_LINES,
    quote="obs_wl_vac(nm) 121.56701, ritz_wl_vac(nm) 121.56701, intens 840000, Ei(eV) 0.00000000000000, "
    "Ek(eV) 10.1988358, conf_i 1s, conf_k 2",
)
_IONISE = Source(
    cite=f"{_ASD}, Ionization Energies, H I (read 2026-12-23)",
    url="https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html",
    quote="At. num 1, Sp. Name H I, Ionization Energy (eV) (13.598434599702), Uncertainty (eV) 0.000000000012",
)
_BOHR = Source(
    cite="Wikipedia, “Bohr model”, §Electron energy levels",
    url=f"{_WIKI}Bohr_model",
    quote="An electron in the lowest energy level of hydrogen (n = 1) therefore has about 13.6 eV less energy than a "
    "motionless electron infinitely far from the nucleus. The next energy level (n = 2) is −3.4 eV.",
)
_SODIUM = Source(
    cite=f"{_ASD}, Lines, Na I, 380–780 nm (observed wavelengths in air, read 2026-12-23)",
    url=_LINES,
    quote="obs_wl_air(nm) 588.995095, intens 80000; obs_wl_air(nm) 589.592424, intens 40000",
)
_HELIUM = Source(
    cite=f"{_ASD}, Lines, He I, 380–780 nm (observed wavelengths in air, read 2026-12-23)",
    url=_LINES,
    quote="obs_wl_air(nm) 402.61914, intens 50*; 447.14802, 200*; 501.56783, 100; 587.5621, 500*; 667.8151, 100",
)
_FRAUNHOFER = Source(
    cite="Wikipedia, “Fraunhofer lines”, §Naming",
    url=f"{_WIKI}Fraunhofer_lines",
    quote="D₁ Na 589.592 … D₂ Na 588.995 … The D₁ and D₂ lines form a pair known as the “sodium doublet”",
)
_ECLIPSE = Source(
    cite="Wikipedia, “Helium”, §Scientific discoveries",
    url=f"{_WIKI}Helium",
    quote="The first evidence of helium was observed on August 18, 1868, as a bright yellow line with a wavelength of "
    "587.49 nanometers in the spectrum of the chromosphere of the Sun. … This line was initially assumed to be sodium.",
)

#: The tables' numbers, written out again by hand, nm.
_D_LAMP = (588.995095, 589.592424)
_D_SUN = (588.995, 589.592)
_HELIUM_NM = (402.61914, 447.14802, 501.56783, 587.5621, 667.8151)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: hydrogen's tube, the page's sharpness, the
    red line's jump, nothing claimed, and what the case changes."""
    out: dict[str, float | str] = {
        "light": "hydrogen",
        "riddle": 0.0,
        "sharp_nm": 0.1,
        "upper": 3.0,
        "lower": 2.0,
        "claims": "",
    }
    out.update(values)
    return out


def _run_into_one(places: tuple[float, ...], sharp_nm: float) -> int:
    """How many lines are left if neighbours nearer than ``sharp_nm`` run into one."""
    ordered = sorted(places)
    return 1 + sum(b - a >= sharp_nm for a, b in pairwise(ordered))


CASES: tuple[Case, ...] = (
    Case(
        key="red",
        unit="nm",
        # Measured: 656.279 nm in air.
        expected=lambda: 656.279,
        measured=lambda: engine.figures(engine.Look(), ()).shown_nm,
        # The bare formula: 656.288 nm, 1.4e-5 off, the splitting and relativity left out.
        tolerance=2e-5,
        sources=(_RED, _FORMULA, _AIR),
        setting=_setting(claims="hydrogen"),
    ),
    Case(
        key="limit",
        unit="nm",
        # Balmer's number h, from Ångström's four lines: 364.56 nm.
        expected=lambda: 364.56,
        measured=lambda: engine.figures(engine.Look(upper=20), ()).limit_nm,
        # 364.601 nm: Ångström's lines lie a ten-thousandth below NIST's (656.210 for 656.279).
        tolerance=2e-4,
        sources=(_BALMER,),
        setting=_setting(upper=20.0),
    ),
    Case(
        key="lyman",
        unit="nm",
        # Measured, in vacuum: 121.56701 nm.
        expected=lambda: 121.56701,
        measured=lambda: engine.figures(engine.Look(upper=2, lower=1), ()).shown_nm,
        # 121.56845 nm, 1.2e-5 off, as the red line.
        tolerance=2e-5,
        sources=(_LYMAN, _FORMULA),
        setting=_setting(upper=2.0, lower=1.0),
    ),
    Case(
        key="let_go",
        unit="eV",
        # The energy that takes the electron off hydrogen's lowest step.
        expected=lambda: 13.598434599702,
        measured=lambda: -engine.figures(engine.Look(upper=2, lower=1), ()).lower_ev,
        # 13.59829 eV: the same hundred-thousandth.
        tolerance=2e-5,
        sources=(_IONISE, _BOHR),
        setting=_setting(upper=2.0, lower=1.0),
    ),
    Case(
        key="sun_sodium",
        unit="",
        # 588.995095 beside 588.995, 589.592424 beside 589.592: both within a thousandth of a nm.
        expected=lambda: sum(any(abs(lamp - sun) < 0.1 for sun in _D_SUN) for lamp in _D_LAMP),
        measured=lambda: engine.figures(engine.Look(light="sun"), ("sodium",)).there["sodium"],
        # A count.
        tolerance=1e-9,
        sources=(_SODIUM, _FRAUNHOFER),
        setting=_setting(light="sun", claims="sodium"),
    ),
    Case(
        key="coarse",
        unit="",
        # Helium's five and sodium's two; at 2.5 nm the yellow ones, 587.56, 589.00 and 589.59, run into one: 5.
        expected=lambda: _run_into_one(_HELIUM_NM + _D_LAMP, 2.5),
        measured=lambda: engine.figures(engine.Look(light="riddle", riddle=3, sharp_nm=2.5), ("helium",)).lines,
        # A count.
        tolerance=1e-9,
        sources=(_HELIUM, _SODIUM, _ECLIPSE),
        derived=True,
        setting=_setting(light="riddle", riddle=3.0, sharp_nm=2.5, claims="helium"),
    ),
)
