"""Bright on little power, checked: the lumens a watt of a wire at 2800 K and of the best glowing body against published
figures; a real 60 W bulb's lumens against the model's black wire; a green laser's light at 532 nm; a warm white diode that
turns three tenths of its power into light against Murphy's rule of thumb; and the power 800 lumens take in the eye's best
green (derived: the lumens divided by the most there is).

Murphy's paper was read whole, on arXiv. Its own best temperature, 6640 K, gives 96.1 lm/W there; Klipstein, whom Wikipedia
quotes, has 95 at 6600 K, and the page's sum gives 95.4, so the case leans on the second. There is no time loop to check: the
page draws the browser port (``simulate/lumens.ts``), held to this engine by ``simulate/cases``. The expected values are the
sources' numbers, never the engine's own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import luminous_efficacy as engine

_MURPHY = "T. W. Murphy, “Maximum Spectral Luminous Efficacy of White Light”, arXiv:1309.7039 (2013)"
_URL_MURPHY = "https://arxiv.org/abs/1309.7039"

_BULB = Source(
    cite=f"{_MURPHY}, §II",
    url=_URL_MURPHY,
    quote="By comparison, a light bulb at 2800 K has a luminous efficacy—determined in the manner above—of 15 lm/W, with "
    "6% of its light in the 400–700 nm band.",
)
_LASER = Source(
    cite=f"{_MURPHY}, §I",
    url=_URL_MURPHY,
    quote="the human eye has 88.5% sensitivity at the 532 nm wavelength of frequency-doubled Nd:YAG lasers, corresponding "
    "to an efficacy of 604 lm/W.",
)
_LEDS = Source(
    cite=f"{_MURPHY}, §IV",
    url=_URL_MURPHY,
    quote="Given that all of the measured spectra in Figs. 7–9 yield spectral efficacies in the 280–350 lm/W range, we "
    "infer that generation efficiencies above about ηE ∼ 0.3 in lights sharing similar spectra will naturally deliver "
    "overall luminous efficacies above 100 lm/W.",
)
_REAL = Source(
    cite="Wikipedia, “LED lamp”, §Comparison table, column “Incandescent”",
    url="https://en.wikipedia.org/wiki/LED_lamp",
    quote="Watts 60 … lumens (mean) 860 … lumens/watt 14.3 … Color temperature kelvin 2700",
)
_BEST = Source(
    cite="Wikipedia, “Luminous efficacy”, §Lighting efficiency, quoting D. L. Klipstein",
    url="https://en.wikipedia.org/wiki/Luminous_efficacy",
    quote="An ideal thermal radiator produces visible light most efficiently at temperatures around 6300 °C (6600 K or "
    "11500 °F). Even at this high temperature, a lot of the radiation is either infrared or ultraviolet, and the "
    "theoretical luminous [efficacy] is 95 lumens per watt.",
)
_MOST = Source(
    cite="Wikipedia, “Luminous efficacy”, §Luminous efficacy of radiation",
    url="https://en.wikipedia.org/wiki/Luminous_efficacy",
    quote="Photopic luminous efficacy of radiation has a maximum possible value of 683.002 lm/W, for monochromatic light "
    "at a wavelength of 555 nm.",
)


def _wire(temperature_k: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"kind": "wire", "temperature_k": temperature_k}


def _lm_w(lamp: engine.Lamp) -> float:
    return engine.figures(lamp).lm_w


CASES: tuple[Case, ...] = (
    Case(
        key="wire",
        unit="lm/W",
        expected=lambda: 15.0,
        measured=lambda: _lm_w(engine.Lamp(temperature_k=2800.0)),
        # Two digits in the source.
        tolerance=3.4e-2,
        sources=(_BULB,),
        setting=_wire(2800.0),
    ),
    Case(
        key="real",
        unit="lm/W",
        expected=lambda: 860.0 / 60.0,
        measured=lambda: _lm_w(engine.Lamp(temperature_k=2700.0)),
        # A bulb from the shop: tungsten is no black body, and the gas in the bulb takes heat.
        tolerance=0.15,
        sources=(_REAL,),
        setting=_wire(2700.0),
    ),
    Case(
        key="hottest",
        unit="lm/W",
        expected=lambda: 95.0,
        measured=lambda: _lm_w(engine.Lamp(temperature_k=6600.0)),
        # Two digits in the source.
        tolerance=5.3e-3,
        sources=(_BEST,),
        setting=_wire(6600.0),
    ),
    Case(
        key="laser",
        unit="lm/W",
        expected=lambda: 604.0,
        measured=lambda: _lm_w(engine.Lamp("line", wavelength_nm=532.0)),
        # Straight between the table's steps of 5 nm.
        tolerance=2e-3,
        sources=(_LASER,),
        setting={"kind": "line", "wavelength_nm": 532.0},
    ),
    Case(
        key="diode",
        unit="lm/W",
        expected=lambda: 100.0,
        measured=lambda: _lm_w(engine.Lamp("led", light_share=0.3)),
        # A rule of thumb over several lamps, "about".
        tolerance=0.1,
        sources=(_LEDS,),
        setting={"kind": "led", "light_share": 0.3},
    ),
    Case(
        key="least",
        unit="W",
        # 800 / 683.002 = 1.1713 W.
        expected=lambda: 800.0 / 683.002,
        measured=lambda: engine.figures(engine.Lamp("line", wavelength_nm=555.0)).watts,
        tolerance=1e-9,
        sources=(_MOST,),
        derived=True,
        setting={"kind": "line", "wavelength_nm": 555.0},
    ),
)
