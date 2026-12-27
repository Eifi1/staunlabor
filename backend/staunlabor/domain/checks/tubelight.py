"""The tube that shines unseen, checked: the frequency of the mercury's strongest line; how much of the ultraviolet's energy the
visible light keeps, 45 % by Wikipedia; the light of a measured 40 W tube, 3400 lm; the coat's best thickness, four grains; the
neutral white's place in the CIE's colour chart; and the share of the power a red coat turns into light, by hand (derived).

Two of them say less than they seem to. The loss of light per layer was chosen for the four grains, so ``optimum`` only shows that
the whole reckoning, mercury's own light included, still has its peak there. And ``output`` is a wide one: the model leaves losses
out and comes out 16 % too bright, which the page says.

There is no time loop: the page draws the browser port (``simulate/tubelight.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import fluorescent_tube as engine

_REVIEW = "https://www.electrochem.org/dl/interface/sum/sum98/IF6-98-Page28-31.pdf"
_REVIEW_CITE = "A. M. Srivastava, T. J. Sommerer, “Fluorescent Lamp Phosphors”, The Electrochemical Society Interface, Summer 1998, pp. 28–31"

_LINE = Source(
    cite="Wikipedia, “Germicidal lamp”, §Low-pressure mercury lamps",
    url="https://en.wikipedia.org/wiki/Germicidal_lamp",
    quote="Low-pressure mercury lamps are very similar to a fluorescent lamp, with a wavelength of 253.7 nm (1182.5 THz).",
)
_KEPT = Source(
    cite="Wikipedia, “Fluorescent lamp”, §Losses",
    url="https://en.wikipedia.org/wiki/Fluorescent_lamp",
    quote="Incident photons have an energy of 5.5 electron volts but produce visible light photons with energy around 2.5 "
    "electron volts, so only 45% of the UV energy is used; the rest is dissipated as heat.",
)
_DISCHARGE = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW,
    quote="The discharge converts about two-thirds of the input electric power into atomic mercury line emission at 254 nm … An "
    "additional 10–20 percent of the input power is converted to 185 nm radiation",
)
_LUMENS = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW,
    quote="one could simultaneously combine markedly high color rendering (CRI ~ 80) with high efficacy (3400 lumens in an F40T12 "
    "fluorescent lamp). … (these lamps consume 40 W of electric power and have a tube diameter of 12/8ths inch)",
)
_THICKNESS = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW,
    quote="The optimum coating weight occurs where the phosphor layer is sufficiently thick to absorb the incident ultraviolet "
    "radiation, but not so thick to cause unnecessary reflection and absorption of the generated visible radiation. The optimum "
    "thickness is about four phosphor particles.",
)
_RED_POWDER = Source(
    cite=f"{_REVIEW_CITE}: the red powder, Y2O3:Eu3+",
    url=_REVIEW,
    quote="It consists of a dominant peak at 611 nm … The quantum efficiency of this phosphor is close to unity",
)
#: The page's one yield for all powders is this green one's.
_GREEN_POWDER = Source(
    cite=f"{_REVIEW_CITE}: a green powder, Sr3Gd2Si6O18:Pb2+,Mn2+",
    url=_REVIEW,
    quote="The quantum efficiency of 87 percent is comparable to the quantum efficiency of Tb3+ luminescence of rare-earth "
    "phosphors.",
)
_CHART = Source(
    cite="Wikipedia, “Standard illuminant”, table of white points (CIE 1931, 2°)",
    url="https://en.wikipedia.org/wiki/Standard_illuminant",
    quote="FL11 0.38052 0.37713 0.38541 0.37123 4000 Philips TL84, Ultralume 40",
)
_TABLE = Source(
    cite="CIE, “Relative spectral power distributions of illuminants representing typical fluorescent lamps” (2018), from "
    "CIE 015:2018; data CC BY-SA 4.0",
    url="https://doi.org/10.25039/CIE.DS.ukaymjdn",
    quote="Relative spectral power distributions of illuminants representing typical fluorescent lamps, wavelength range: 380 nm "
    "to 780 nm, wavelength increment: 5 nm, original source: CIE 015:2018 table 10.1, 10.2, 10.3",
)

_PAGE = engine.Tube()
_RED = engine.Tube(coat="red")


def _setting(tube: engine.Tube) -> dict[str, float | str]:
    return {"coat": tube.coat, "layers": tube.layers, "power_w": tube.power_w}


def _frequency() -> float:
    """The strongest line's quantum over Planck's constant, THz."""
    return engine.quantum_ev(engine.UV[0][0]) * 1.602176634e-19 / 6.62607015e-34 / 1e12


def _kept() -> float:
    shown = engine.figures(_PAGE)
    return shown.visible_ev / shown.uv_ev


def _brightest() -> float:
    """The thickness that gives the most light, by trying every hundredth of a layer."""
    return max((k / 100 for k in range(1201)), key=lambda n: engine.figures(engine.Tube(layers=n)).lumens)


def _x() -> float:
    """The neutral coat's ``x`` in the CIE's chart; the quanta's shares turned back into powers."""
    sums = [sum(part / nm * colour.matching(nm)[k] for nm, part in engine.spectrum("neutral")) for k in range(3)]
    return sums[0] / sum(sums)


def _red_share() -> float:
    """Each ultraviolet line's power times its wavelength over the red one's, for the quanta caught, answered and let out by
    four layers; and a hundredth of the power, mercury's own light, let out too."""
    out = math.exp(-4 / (math.exp(4) - 1))
    return ((2 / 3 * 253.7 + 0.15 * 184.45) / 611 * 0.87 * (1 - math.exp(-4)) + 0.01) * out


CASES: tuple[Case, ...] = (
    Case(
        key="frequency",
        unit="THz",
        # "1182.5 THz"; 253.7 nm in a vacuum are 1181.7.
        expected=lambda: 1182.5,
        measured=_frequency,
        tolerance=0.001,
        sources=(_LINE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="stokes",
        unit="",
        # The article says 45 %.
        expected=lambda: 0.45,
        measured=_kept,
        # The source's 5.5 and 2.5 eV are rounded to half an electron volt; the page has 5.14 and 2.25.
        tolerance=0.04,
        sources=(_KEPT, _DISCHARGE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="output",
        unit="lm",
        expected=lambda: 3400.0,
        measured=lambda: engine.figures(_PAGE).lumens,
        # A real tube loses light the model leaves out.
        tolerance=0.2,
        sources=(_LUMENS, _DISCHARGE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="optimum",
        unit="",
        expected=lambda: 4.0,
        measured=_brightest,
        # Mercury's own light would rather have no coat: 3.97.
        tolerance=0.02,
        sources=(_THICKNESS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="colour",
        unit="",
        expected=lambda: 0.38052,
        measured=_x,
        # The table goes in steps of 5 nm.
        tolerance=0.001,
        sources=(_CHART, _TABLE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="red",
        unit="",
        # 0.2646
        expected=_red_share,
        measured=lambda: engine.figures(_RED).light,
        tolerance=1e-9,
        sources=(_DISCHARGE, _RED_POWDER, _GREEN_POWDER),
        derived=True,
        setting=_setting(_RED),
    ),
)
