"""The lamp that takes all colours, checked: a red thing's grey under the sodium lines,
reckoned by hand from the measured table; that no colour at all is left there; the twin
lamp's yellow against the sodium lamp's; the same red by day against the ColorChecker's
published screen colour; and the lamps' own colours, D65 and LED-B3, against the CIE's
coordinates.

The task's references were written from memory. NIST's table gives the lines, 588.995 and
589.592 nm, with intensities 80 000 and 40 000. The reflectances are Ohta's of 1997, read in
the open-source library ``colour`` (BSD-3), his book not. Wikipedia's tables of standard
illuminants, of the ColorChecker and its CIELAB formulas were read as rendered pages, its article on
the sodium lamp in its source text.

There is no time loop: the page draws the browser port (``simulate/sodium.ts``), held to
this engine by ``engine-cases.json``; what is measured here is what the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sodium_lamp as engine

_LINES = Source(
    cite="NIST Atomic Spectra Database, Na I, 588 to 590 nm in air",
    url="https://physics.nist.gov/cgi-bin/ASD/lines1.pl?spectra=Na+I&low_w=588&upp_w=590&unit=1&format=3"
    "&line_out=0&en_unit=0&output=0&show_obs_wl=1&show_calc_wl=1&order_out=0&show_av=2&intens_out=on&allowed_out=1"
    "&submit=Retrieve+Data",
    quote="obs_wl_air(nm) … intens: 588.995095, 80000; 589.592424, 40000",
)
_LAMP = Source(
    cite="Wikipedia, “Sodium-vapor lamp”, §Low-pressure sodium",
    url="https://en.wikipedia.org/wiki/Sodium-vapor_lamp",
    quote="These lamps produce a virtually monochromatic light averaging a 589.3 nm wavelength (actually two dominant "
    "spectral lines very close together at 589.0 and 589.6 nm). The colors of objects illuminated by only this narrow "
    "bandwidth are difficult to distinguish.",
)
_CHART = Source(
    cite="N. Ohta, The basis of color reproduction engineering (1997), the ColorChecker's field “red”, as given in "
    "the library colour, colour_checkers/sds.py",
    url="https://github.com/colour-science/colour/blob/develop/colour/characterisation/datasets/colour_checkers/sds.py",
    quote="585: 0.086, 590: 0.109,",
)
_LAB = Source(
    cite="Wikipedia, “CIELAB color space”, §From CIEXYZ to CIELAB",
    url="https://en.wikipedia.org/wiki/CIELAB_color_space",
    quote="L* = 116 f(Y/Yn) − 16, a* = 500 (f(X/Xn) − f(Y/Yn)), b* = 200 (f(Y/Yn) − f(Z/Zn)) … X, Y, and Z describe the "
    "color stimulus considered and Xn, Yn, Zn describe a specified white achromatic reference illuminant.",
)
_METAMER = Source(
    cite="Wikipedia, “Metamerism (color)”",
    url="https://en.wikipedia.org/wiki/Metamerism_(color)",
    quote="Metamerism occurs because each type of cone responds to the cumulative energy from a broad range of "
    "wavelengths, so that different combinations of light across all wavelengths can produce an equivalent receptor "
    "response and the same tristimulus values or color sensation.",
)
_OBSERVER = Source(
    cite="CIE 018:2019, the dataset CIE_xyz_1931_2deg",
    url="https://files.cie.co.at/Publications-datasets/CIE_xyz_1931_2deg.csv",
    quote="585,0.978600000000,0.8163000000000,0.001400000000 … 590,1.026300000000,0.7570000000000,0.001100000000",
)
_RED = Source(
    cite="Wikipedia, “ColorChecker”, the table of colours, index 15 (the maker's own sRGB value)",
    url="https://en.wikipedia.org/wiki/ColorChecker",
    quote="15 | Red | 5 R 4/12 | 0.539 0.313 12.0 | #af363c",
)
_SCREEN = Source(
    cite="Wikipedia, “sRGB”, §Primaries, table “CIE values of sRGB primaries”",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="Y 0.2126 0.7152 0.0722 1.0000",
)
_D65 = Source(
    cite="Wikipedia, “Illuminant D65”, §Definition",
    url="https://en.wikipedia.org/wiki/Illuminant_D65",
    quote="x = 0.31272, y = 0.32903",
)
_LED = Source(
    cite="Wikipedia, “Standard illuminant”, §Illuminant series LED and §White points of standard illuminants",
    url="https://en.wikipedia.org/wiki/Standard_illuminant",
    quote="LED-B1 through B5 define standard LED illuminants with phosphor-converted blue light. … LED-B3 0.3756 0.3723 "
    "… 4103",
)


def _setting(lamp: str, thing: str = "red") -> dict[str, float | str]:
    return {"lamp": lamp, "centre_nm": 589.0, "width_nm": 1.0, "thing": thing}


def _of(lamp: str, thing: str = "red") -> engine.SodiumFigures:
    return engine.figures(engine.Look(lamp=lamp, thing=thing))  # type: ignore[arg-type]


#: The two lines' mean, two parts to one: 589.194 nm.
_MEAN_NM = (2 * 588.995 + 589.592) / 3
#: How far it stands between the tables' steps at 585 and 590 nm.
_BETWEEN = (_MEAN_NM - 585) / 5


def _lines_x() -> float:
    """``x = x̄/(x̄ + ȳ + z̄)`` at the lines' mean, straight between the CIE's steps."""
    low, high = (0.9786, 0.8163, 0.0014), (1.0263, 0.757, 0.0011)
    x, y, z = (a + _BETWEEN * (b - a) for a, b in zip(low, high, strict=True))
    return x / (x + y + z)


def _lightness_of_af363c() -> float:
    """The screen's red #af363c: each channel out of sRGB's curve, weighted to Y, and L* of that."""
    r, g, b = (((c / 255 + 0.055) / 1.055) ** 2.4 for c in (0xAF, 0x36, 0x3C))
    return 116 * (0.2126 * r + 0.7152 * g + 0.0722 * b) ** (1 / 3) - 16


CASES: tuple[Case, ...] = (
    Case(
        key="red_grey",
        unit="",
        # 0.086 + (589.194 − 585)/5 · 0.023 = 0.1053: a tenth of the light, at the only wavelength there is.
        expected=lambda: 0.086 + _BETWEEN * (0.109 - 0.086),
        measured=lambda: _of("sodium").red.bright,
        # The eye weighs the two lines a little differently: 6 parts in 100 000.
        tolerance=1e-3,
        sources=(_LINES, _CHART),
        derived=True,
        setting=_setting("sodium"),
    ),
    Case(
        key="no_colour",
        unit="",
        # X, Y and Z all shrink by the same number, so a* = b* = 0.
        expected=lambda: 0.0,
        measured=lambda: _of("sodium", "orange").thing.chroma,
        # Two lines, 0.6 nm apart, not one: a hundredth of a unit is left.
        tolerance=0.02,
        sources=(_LAMP, _LAB),
        derived=True,
        setting=_setting("sodium", "orange"),
    ),
    Case(
        key="twin_yellow",
        unit="",
        # 1.0186/(1.0186 + 0.7666 + 0.0011) = 0.5702.
        expected=_lines_x,
        measured=lambda: _of("twin").lamp_x,
        # The table's five digits, and the lines' mean for the two lines.
        tolerance=1e-4,
        sources=(_LINES, _OBSERVER, _METAMER),
        derived=True,
        setting=_setting("twin"),
    ),
    Case(
        key="red_by_day",
        unit="",
        # #af363c has Y = 0.1208, so L* = 41.3.
        expected=_lightness_of_af363c,
        measured=lambda: _of("day").red.lightness,
        # Another chart measured by others, given for a screen in whole steps of 255.
        tolerance=0.03,
        sources=(_RED, _SCREEN, _LAB),
        setting=_setting("day"),
    ),
    Case(
        key="daylight",
        unit="",
        expected=lambda: 0.31272,
        measured=lambda: _of("day").lamp_x,
        # Five digits in the source; the page sums every 5 nm.
        tolerance=1e-4,
        sources=(_D65,),
        setting=_setting("day", "white"),
    ),
    Case(
        key="white_led",
        unit="",
        expected=lambda: 0.3756,
        measured=lambda: _of("led").lamp_x,
        # Four digits in the source.
        tolerance=2e-4,
        sources=(_LED,),
        setting=_setting("led", "white"),
    ),
)
