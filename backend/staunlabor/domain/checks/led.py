"""Light from a crystal, checked: Planck's constant out of four real diodes, by the line and by
one diode alone, against what the University of California, Santa Barbara, worked out of the same
readings; the width of the light's line against a lecture's; and the voltage a red diode needs at
an ordinary current against Wikipedia's range.

Read: Santa Barbara's lecture demonstration 88.10, "Planck's constant"; the University of
Connecticut's laboratory sheet "The Current-Voltage Characteristics of an LED and a Measurement of
Planck's Constant"; NPTEL's lecture on the light-emitting diode, whose formulas stand as pictures;
C. Kotabage, arXiv:1811.05799; Wikipedia's "Light-emitting diode", "Light-emitting diode physics"
and "Band gap"; the Nobel press release of 2014. Not read: Schubert's book, Morehouse's answer in
the American Journal of Physics, Sze's book.

The model's missing 0.33 V are the mean of the same four readings, so the four cases on them check the
page's arithmetic; the width and the red diode's voltage check the model.
"""

from __future__ import annotations

from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import led_light as engine

_UCSB = (
    "University of California, Santa Barbara, Physics Lecture Demonstrations, 88.10, “Planck’s constant demonstration”"
)
_UCSB_URL = "https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/88.10.html"

_READINGS = Source(
    cite=_UCSB,
    url=_UCSB_URL,
    quote="One emits in the IR (940 nm), the second emits in the red (660 nm), the third emits green (568 nm), and the "
    "fourth emits blue (468 nm). … the voltages across the LEDs themselves were 1.06 V, 1.50 V, 1.78 V and 2.36 V, "
    "respectively.",
)
_LINE = Source(
    cite=_UCSB,
    url=_UCSB_URL,
    quote="The slope of the regression line with these measurements substituted for their respective values above is "
    "6.410 × 10⁻³⁴ J·s, which is only about 3% low. (The average of the individual calculations is 5.48 × 10⁻³⁴ J·s, "
    "which is about 17% low.)",
)
_CIRCUIT = Source(
    cite=_UCSB,
    url=_UCSB_URL,
    quote="A typical set of voltages (measured across the whole circuit) for the LEDs as shown above, in respective "
    "order, is 0 V, 1.19 V, 1.50 V, 1.80 V and 2.36 V. … A least-squares linear fit of these data gives a regression "
    "line with a slope of 5.79 × 10⁻³⁴ J·s, which is about 12% low.",
)
_GREEN = Source(
    cite=_UCSB,
    url=_UCSB_URL,
    quote="(5.68× 10⁻⁷ m)(2.85× 10⁻¹⁹ J)/2.998 × 10⁸ m/s = 5.40× 10⁻³⁴ J·s, which are in error by about -20% and -18%, "
    "respectively.",
)
_WIDTH = Source(
    cite="NPTEL, Optoelectronics, module 6, “Light Emitting Diode (LED)”, lecture II, example 4",
    url="https://archive.nptel.ac.in/content/storage2/courses/117101054/mod(LED)/slides/Sec-2/8.html",
    quote="spectrum has a peak in intensity at Δ + kT/2 and the full width at half maximum (FWHM) is 1.8kT. … Substituting "
    "λ = 870 nm and T = 300 K, Δλ = 28.4 nm.",
)
_RED = Source(
    cite="Wikipedia, “Light-emitting diode physics”, table of materials",
    url="https://en.wikipedia.org/wiki/Light-emitting_diode_physics",
    quote="Red … 610 < λ < 760 … 1.63 < ΔV < 2.03",
)
_DIODE = Source(
    cite="University of Connecticut, Physics 258/259, “The Current-Voltage Characteristics of an LED and a Measurement of "
    "Planck’s Constant” (2004)",
    url="https://www.phys.uconn.edu/~hamilton/phys258/N/led.pdf",
    quote="An operational definition of the threshold voltage could be that value of the bias voltage when the current "
    "reaches 0.01 mA. … the 100 Ω current-limiting resistor is included in the circuit. … The equation usually discussed "
    "is I = B exp(−Eg/kT + eV/kT)",
)

_PAGE = engine.Setup()
#: The gap, eV, whose light is brightest at 870 nm.
_GAP_870 = 1.4122


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its start, and what the case changes."""
    out: dict[str, float | str] = {
        "supply_v": _PAGE.supply_v,
        "diode": _PAGE.diode,
        "own_gap_ev": _PAGE.own_gap_ev,
        "glow_ma": _PAGE.glow_ma,
        "readings": _PAGE.readings,
    }
    out.update(values)
    return out


def _shown(**values: float | str) -> engine.LedFigures:
    return engine.figures(replace(_PAGE, **values))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="line",
        unit="10⁻³⁴ J·s",
        expected=lambda: 6.410,
        measured=lambda: _shown(readings="diode").line_h,
        # The page's energies are 1.602·10⁻¹⁹ J a volt, there rounded to three digits first: 0.13 %.
        tolerance=3e-3,
        sources=(_LINE, _READINGS),
        setting=_setting(readings="diode"),
    ),
    Case(
        key="circuit",
        unit="10⁻³⁴ J·s",
        expected=lambda: 5.79,
        measured=lambda: _shown(readings="circuit").line_h,
        # The same rounding: 0.31 %.
        tolerance=5e-3,
        sources=(_CIRCUIT, _READINGS),
        setting=_setting(readings="circuit"),
    ),
    Case(
        key="green",
        unit="10⁻³⁴ J·s",
        # 1.78 V · 1.602·10⁻¹⁹ C · 568 nm / 2.998·10⁸ m/s = 5.40·10⁻³⁴ J·s.
        expected=lambda: 5.40,
        measured=lambda: _shown(readings="diode", diode="green").alone_h or 0.0,
        # Three digits there.
        tolerance=1e-3,
        sources=(_GREEN, _READINGS),
        setting=_setting(readings="diode", diode="green"),
    ),
    Case(
        key="mean",
        unit="10⁻³⁴ J·s",
        # (5.32 + 5.29 + 5.40 + 5.90)/4 = 5.48.
        expected=lambda: 5.48,
        measured=lambda: _shown(readings="diode").mean_h,
        # Three digits there.
        tolerance=1e-3,
        sources=(_LINE, _READINGS),
        setting=_setting(readings="diode"),
    ),
    Case(
        key="width",
        unit="nm",
        expected=lambda: 28.4,
        measured=lambda: _shown(own_gap_ev=_GAP_870).diodes[-1].width_nm,
        # 1.8 there is 1.795 here: 0.26 %.
        tolerance=5e-3,
        sources=(_WIDTH,),
        setting=_setting(diode="own", own_gap_ev=_GAP_870),
    ),
    Case(
        key="red",
        unit="V",
        # The middle of 1.63 to 2.03 V.
        expected=lambda: (1.63 + 2.03) / 2,
        measured=lambda: _shown(supply_v=3.6).diodes[1].diode_v,
        # Half the range: 0.20 V in 1.83.
        tolerance=0.2 / 1.83,
        sources=(_RED, _DIODE),
        setting=_setting(supply_v=3.6),
    ),
)
