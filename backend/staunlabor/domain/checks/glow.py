"""Why glowing things turn red and then white, checked: where the sun's light is
strongest, by CODATA's constant of Wien's law; the product of that wavelength and the
temperature as Lummer and Pringsheim measured it in 1900, 2940 µm·K, which Planck used;
the colour of a lamp at 2855.54 K against the CIE's illuminant A; the one colour the old
account gives every body, against the published end of the Planckian locus; the lumens a
watt of a black body at 4000 K against a published table; and red against blue light at
1100 K (derived: Planck's law put in twice and divided).

The task's references were written from memory. Planck's paper of 1901 was read whole in
an English typescript of it. English Wikipedia's "Planckian locus" was the source for the
old account's colour in place of a paper on colour. Not used: "Black-body radiation" there
has one visible photon every 41 seconds from a square metre at 300 K; Planck's law, summed
here in two ways, gives one every 82 seconds, so the page states its own figure and no
case leans on that one.

There is no time loop to check: the page draws the browser port (``simulate/glow.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the engine's
:func:`figures`. The expected values are the sources' numbers and formulas worked by
hand, never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import blackbody_glow as engine

_URL_PLANCK_1901 = "https://strangepaths.com/files/planck1901.pdf"

_WIEN = Source(
    cite="NIST, CODATA Value: Wien wavelength displacement law constant (2022 CODATA recommended values)",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?bwien",
    quote="Numerical value 2.897 771 955... x 10-3 m K. Standard uncertainty (exact)",
)
_WIEN_LAW = Source(
    cite="Wikipedia, “Wien's displacement law”, introduction",
    url="https://en.wikipedia.org/wiki/Wien%27s_displacement_law",
    quote="the spectral radiance of black-body radiation per unit wavelength, peaks at the wavelength λpeak given by: "
    "λpeak = b/T where T is the absolute temperature and b is a constant of proportionality called Wien's displacement "
    "constant",
)
_SUN = Source(
    cite="Wikipedia, “Color temperature”, §The Sun",
    url="https://en.wikipedia.org/wiki/Color_temperature",
    quote="The Sun closely approximates a black-body radiator. The effective temperature, defined by the total "
    "radiative power per square unit, is 5,772 K.",
)
_MEASURED = Source(
    cite="M. Planck, “On the Law of Distribution of Energy in the Normal Spectrum”, Ann. Phys. 4, 553 (1901), §12 "
    "(English typescript, K. Ando)",
    url=_URL_PLANCK_1901,
    quote="O. Lummer and E. Pringswim determined the product λmθ, where λm is the wavelength of maximum energy in air "
    "at temperature θ, to be 2940 micron·degree.",
)
_ILLUMINANT = Source(
    cite="Wikipedia, “Standard illuminant”, §Illuminant A",
    url="https://en.wikipedia.org/wiki/Standard_illuminant",
    quote="Its relative spectral power distribution is that of a Planckian radiator at a temperature of approximately "
    "2856 K. … Tnew = Told × 1.4388/1.435 = 2848 K × 1.002648 = 2855.54 K. … the chromaticity coordinates using the "
    "standard observer are (x, y) = (0.44758, 0.40745).",
)
_LOCUS = Source(
    cite="Wikipedia, “Planckian locus”, §Infinite temperature",
    url="https://en.wikipedia.org/wiki/Planckian_locus",
    quote="The Planckian locus terminates at CIE xy coordinates (0.2399, 0.2340), or an sRGB value of (148, 177, 255) "
    "or #94b1ff, a light blue color known as perano. This is because of the Rayleigh-Jeans law, which states that at "
    "frequencies much lower than the peak frequency of a black-body radiator, spectral power is inversely proportional "
    "to the fourth power of the wavelength.",
)
_OLD = Source(
    cite="Wikipedia, “Rayleigh–Jeans law”, introduction",
    url="https://en.wikipedia.org/wiki/Rayleigh%E2%80%93Jeans_law",
    quote="Bλ(T) = 2ckBT/λ4 … The Rayleigh–Jeans law agrees with experimental results at large wavelengths (low "
    "frequencies) but strongly disagrees at short wavelengths (high frequencies).",
)
_EFFICACY = Source(
    cite="Wikipedia, “Luminous efficacy”, §Luminous efficacy of radiation, table “Photopic vision”",
    url="https://en.wikipedia.org/wiki/Luminous_efficacy",
    quote="Luminous efficacy of radiation measures the fraction of electromagnetic power which is useful for lighting. "
    "It is obtained by dividing the luminous flux by the radiant flux. … Black-body, 4000 K, ideal | 54.7 | 8%",
)
_PLANCK = Source(
    cite="Wikipedia, “Ultraviolet catastrophe”, §Solution",
    url="https://en.wikipedia.org/wiki/Ultraviolet_catastrophe",
    quote="Bλ(λ, T) = 2hc2/λ5 · 1/(exp(hc/(λkBT)) − 1)",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_B = 2.897771955e-3
_H, _C, _K = 6.62607015e-34, 299_792_458.0, 1.380649e-23


def _setting(temperature_k: float, law: str = "planck") -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"temperature_k": temperature_k, "law": law}


def _bracket(nm: float, t_k: float) -> float:
    """``λ⁵·(e^(hc/λkT) − 1)`` in nm⁵: Planck's law without what cancels."""
    return nm**5 * (math.exp(_H * _C / (nm * 1e-9 * _K * t_k)) - 1)


def _peak_times_t(t_k: float) -> float:
    """The page's strongest wavelength times the temperature, µm·K."""
    peak = engine.figures(engine.Glow(t_k)).peak_nm
    assert peak is not None
    return peak * 1e-3 * t_k


CASES: tuple[Case, ...] = (
    Case(
        key="sun_peak",
        unit="nm",
        # 2.897771955·10⁻³ / 5772 = 502.04 nm.
        expected=lambda: _B / 5772 * 1e9,
        measured=lambda: _peak_times_t(5772.0) / 5772 * 1e3,
        tolerance=1e-9,
        sources=(_WIEN, _WIEN_LAW, _SUN),
        setting=_setting(5772.0),
    ),
    Case(
        key="measured_1900",
        unit="µm·K",
        expected=lambda: 2940.0,
        measured=lambda: _peak_times_t(1600.0),
        # A measurement of 1900; today's constant is 1.44 % lower.
        tolerance=2e-2,
        sources=(_MEASURED, _WIEN_LAW),
        setting=_setting(1600.0),
    ),
    Case(
        key="lamp_colour",
        unit="",
        expected=lambda: 0.44758,
        measured=lambda: engine.figures(engine.Glow(2855.54)).x,
        # Five digits in the source; the page sums every 5 nm.
        tolerance=1e-4,
        sources=(_ILLUMINANT,),
        setting=_setting(2855.54),
    ),
    Case(
        key="old_colour",
        unit="",
        expected=lambda: 0.2399,
        measured=lambda: engine.figures(engine.Glow(300.0, "old")).x,
        # Four digits in the source.
        tolerance=4e-4,
        sources=(_LOCUS, _OLD),
        setting=_setting(300.0, "old"),
    ),
    Case(
        key="efficacy",
        unit="lm/W",
        expected=lambda: 54.7,
        measured=lambda: engine.figures(engine.Glow(4000.0)).efficacy_lm_w or 0.0,
        # Three digits in the source.
        tolerance=1e-3,
        sources=(_EFFICACY,),
        setting=_setting(4000.0),
    ),
    Case(
        key="red_over_blue",
        unit="",
        # 450⁵·(e^29.0662 − 1) over 650⁵·(e^20.1228 − 1): 1217.8 times.
        expected=lambda: _bracket(450.0, 1100.0) / _bracket(650.0, 1100.0),
        measured=lambda: 1 / engine.figures(engine.Glow(1100.0)).blue,
        tolerance=1e-9,
        sources=(_PLANCK,),
        derived=True,
        setting=_setting(1100.0),
    ),
)
