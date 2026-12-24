"""The shirt that shines brighter than white, checked: the energy of a black light's quantum; the
blue of tonic water and of a brightened shirt where Wikipedia has them; the pink marker's average
quantum against all 561 readings of its spectrum; the yellow marker's light at its best colour; and
the wavelength at which a brightened shirt gives back most, against measured cotton.

The spectra themselves are measured ones (PhotochemCAD, by way of omlc.org); so a case that only
read one back would check nothing. The first, fourth and fifth cases are worked by hand from the
law or the raw file, the others come from another source than the spectra.

There is no time loop to check: the page draws the browser port (``simulate/fluorescence.ts``), held to
this engine by ``engine-cases.json``. The expected values are never the engine's own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fluorescent_light as engine

_BLACK_LIGHT = Source(
    cite="Wikipedia, “Blacklight”",
    url="https://en.wikipedia.org/wiki/Blacklight",
    quote="A commonly-cited peak for “BLB” lamps, regardless of the type, is 365 nm.",
)
_QUININE = Source(
    cite="Wikipedia, “Quinine”",
    url="https://en.wikipedia.org/wiki/Quinine",
    quote="The UV absorption of quinine peaks around 350 nm (in UVA). Fluorescent emission peaks at around 460 nm "
    "(bright blue/cyan hue).",
)
_BRIGHTENER = Source(
    cite="Wikipedia, “Optical brightener”",
    url="https://en.wikipedia.org/wiki/Optical_brightener",
    quote="chemical compounds that absorb light in the ultraviolet and violet region (usually 340-370 nm) of the "
    "electromagnetic spectrum, and re-emit light in the blue region (typically 420-470 nm)",
)
_RHODAMINE = Source(
    cite="PhotochemCAD 2.1a (Du and others 1998; Dixon, Taniguchi and Lindsey 2005), Rhodamine B in ethanol, the "
    "emission data as kept by S. Prahl, Oregon Medical Laser Center",
    url="https://omlc.org/spectra/PhotochemCAD/html/009.html",
    quote="The fluorescence emission spectrum of Rhodamine B dissolved in ethanol. The excitation wavelength was 510nm. "
    "The quantum yield of this molecule is 0.7",
)
_FLUORESCEIN = Source(
    cite="PhotochemCAD 2.1a, Fluorescein in basic ethanol, as kept by S. Prahl, Oregon Medical Laser Center",
    url="https://omlc.org/spectra/PhotochemCAD/html/037.html",
    quote="These measurements were scaled to make the molar extinction coefficient match the value of 92,300cm-1/M at "
    "500.2nm (Seybold, 1969b). … The quantum yield of this molecule is 0.97 (Seybold, 1969b).",
)
_ABSORBANCE = Source(
    cite="Wikipedia, “Absorbance”",
    url="https://en.wikipedia.org/wiki/Absorbance",
    quote="absorbance is defined as “the negative logarithm of one minus absorptance (absorption fraction: α) as "
    "measured on a uniform sample”.",
)
_COTTON = Source(
    cite="“Quantifying whiteness tolerance for fluorescent textiles using color-difference formulas”, Scientific "
    "Reports (2026)",
    url="https://doi.org/10.1038/s41598-026-50264-0",
    quote="significant differences in the blue region of the visible spectrum (approximately 400–450 nm). In this "
    "region, both FWAs exhibit total radiance factor (R%) values exceeding 100%, which is attributed to fluorescence "
    "emission.",
)

#: The SI's exact values, written out again by hand, not taken from the engine.
_H, _C, _E = 6.62607015e-34, 299_792_458.0, 1.602176634e-19
#: The mean of ``h·c/λ`` over the raw file's 561 readings (520 to 800 nm), each weighted with its count, eV.
_PINK_MEAN = 2.1357


def _setting(thing: engine.Thing, lamp_nm: float) -> dict[str, float | str]:
    return {"thing": thing, "lamp_nm": lamp_nm}


def _at(thing: engine.Thing, lamp_nm: float) -> engine.FluorescenceFigures:
    return engine.figures(engine.Setup(thing, lamp_nm))


CASES: tuple[Case, ...] = (
    Case(
        key="black_light",
        unit="eV",
        expected=lambda: _H * _C / 365e-9 / _E,
        measured=lambda: _at("tonic", 365.0).lamp_ev,
        tolerance=1e-9,
        sources=(_BLACK_LIGHT,),
        derived=True,
        setting=_setting("tonic", 365.0),
    ),
    Case(
        key="tonic_blue",
        unit="nm",
        expected=lambda: 460.0,
        measured=lambda: _at("tonic", 350.0).peak_nm,
        # "Around 460": the spectrum the page uses has its peak at 451, on its 5 nm steps 450.
        tolerance=3e-2,
        sources=(_QUININE,),
        setting=_setting("tonic", 350.0),
    ),
    Case(
        key="shirt_blue",
        unit="nm",
        expected=lambda: 445.0,
        measured=lambda: _at("shirt", 355.0).peak_nm,
        # The middle of 420 to 470 nm, and half that width.
        tolerance=25 / 445,
        sources=(_BRIGHTENER,),
        setting=_setting("shirt", 355.0),
    ),
    Case(
        key="pink_quantum",
        unit="eV",
        expected=lambda: _PINK_MEAN,
        measured=lambda: _at("pink", 532.0).light_ev,
        # The page keeps 41 averages of the 561 readings and leaves the far red out.
        tolerance=5e-3,
        sources=(_RHODAMINE,),
        derived=True,
        setting=_setting("pink", 532.0),
    ),
    Case(
        key="yellow_best",
        unit="",
        expected=lambda: 0.97 * (1 - 10**-3.0),
        measured=lambda: _at("yellow", 500.0).returned,
        tolerance=1e-9,
        sources=(_FLUORESCEIN, _ABSORBANCE),
        derived=True,
        setting=_setting("yellow", 500.0),
    ),
    Case(
        key="cotton",
        unit="nm",
        expected=lambda: 425.0,
        measured=lambda: engine.by_day(1.0).peak_nm,
        # The middle of the measured 400 to 450 nm, and half that width.
        tolerance=25 / 425,
        sources=(_COTTON,),
        setting=_setting("shirt", 365.0),
    ),
)
