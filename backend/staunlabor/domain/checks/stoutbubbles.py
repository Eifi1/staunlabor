"""The bubbles that sink, checked against the paper that explains them: the speed and the Reynolds number of a bubble by itself, and how much
longer a glass of smaller bubbles takes to settle. The film at the wall, its stream and its start are derived: no source gives the prefactor.

Benilov, Cummins and Lee were read whole (arXiv), Watamura and others whole but for the supplement, which stands behind a browser check;
Acrivos and Herbolzheimer only as Peacock, Blanchette and Bush quote them, whose paper was read in its first pages.

The expected values are the papers', or their numbers worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sinking_bubbles as engine


def _limerick(quote: str) -> Source:
    return Source(
        cite="E. S. Benilov, C. P. Cummins, W. T. Lee, “Why do bubbles in Guinness sink?”, arXiv:1205.5233 (2012); "
        "American Journal of Physics 81, 88 (2013)",
        url="https://arxiv.org/abs/1205.5233",
        quote=quote,
    )


def _osaka(quote: str) -> Source:
    return Source(
        cite="T. Watamura, F. Iwatsubo, K. Sugiyama, K. Yamamoto, Y. Yotsumoto, T. Shiono, “Bubble cascade in Guinness beer is caused by "
        "gravity current instability”, Scientific Reports 9, 5718 (2019)",
        url="https://doi.org/10.1038/s41598-019-42094-0",
        quote=quote,
    )


_RIGID = _limerick(
    "Note also that Guinness (as well as vast majority of ‘real’ liquids) contains a lot of surfactants, which make the bubbles behave as "
    "rigid spheres."
)
_LEAVES = _limerick(
    "Then, even if the bubbles were initially distributed uniformly, their upward motion immediately creates a bubble-free zone along the wall"
)
_BUBBLES = _osaka(
    "The mean diameter of bubbles in Guinness was 61 μm, and the volume-concentration of the bubbles was α = 8%."
)
_GLASS = _osaka("where the wall is inclined due to the tapered shape of the glass with inclined angle of ≈ 15 degrees")
_EDGE = _osaka(
    "the falling liquid velocity takes the maximum and thus the free-slip condition is likely to be satisfied"
)
_GROWS = Source(
    cite="T. Peacock, F. Blanchette, J. W. M. Bush, “The stratified Boycott effect”, Journal of Fluid Mechanics 529, 33 (2005), §1",
    url="https://doi.org/10.1017/S002211200500337X",
    quote="Furthermore, Acrivos & Herbolzheimer (1979) showed that to account for the influx of fluid into it, the Boycott layer grows as "
    "δ ∼ x^1/3, where x is the coordinate along the inclined wall.",
)


def _film_by_hand() -> float:
    """The film's thickness in mm, 61 µm, 8 %, 15° and 40 mm: halved in until it carries what the slope above has made."""
    lift = (1007 - 1.223) * 9.81
    made = lift * 61e-6**2 / (18 * 2.06e-3) * math.sin(math.pi / 12) * 0.04
    low, high = 0.0, 0.01
    for _ in range(80):
        middle = (low + high) / 2
        if lift * 0.08 * math.cos(math.pi / 12) * middle**3 / (3 * 2.06e-3) < made:
            low = middle
        else:
            high = middle
    return 1000 * low


def _stream_by_hand() -> float:
    """The film's edge in mm/s: half as fast again as the film on average, which is what it carries by its thickness."""
    made = (1007 - 1.223) * 9.81 * 61e-6**2 / (18 * 2.06e-3) * math.sin(math.pi / 12) * 0.04
    return 1.5 * made / (_film_by_hand() / 1000) * 1000


def _ready_by_hand() -> float:
    leaving_mm_s = (1007 - 1.223) * 9.81 * 61e-6**2 / (18 * 2.06e-3) * math.sin(math.pi / 12) * 1000
    return _film_by_hand() / leaving_mm_s


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pint glass, 61 µm, 8 % of gas, and what the case changes."""
    return {"angle_deg": 15.0, "bubble_um": 61.0, "gas_percent": 8.0, **values}


_LARGE = engine.Setup(bubble_um=122.0, gas_percent=2.0)

CASES: tuple[Case, ...] = (
    Case(
        key="own",
        unit="mm/s",
        expected=lambda: 3.96,
        measured=lambda: engine.figures(_LARGE).own_mm_s,
        # "≈ 3.96": three digits.
        tolerance=0.002,
        sources=(_limerick("Stokes formula for a rigid sphere, u_b = (ρ_l − ρ_b)g d_b²/(18µ_l) ≈ 3.96 mm s−1"), _RIGID),
        setting=_setting(bubble_um=122.0, gas_percent=2.0),
    ),
    Case(
        key="reynolds",
        unit="",
        expected=lambda: 0.24,
        measured=lambda: engine.figures(_LARGE).reynolds,
        # "≈ 0.24": two digits.
        tolerance=0.02,
        sources=(
            _limerick(
                "Re = ρ_l u_b d_b/µ_l ≈ 0.24, confirms that the Stokes formula yields a qualitatively correct value for u_b"
            ),
        ),
        setting=_setting(bubble_um=122.0, gas_percent=2.0),
    ),
    Case(
        key="slower",
        unit="",
        # From 43 to 83 seconds.
        expected=lambda: 83 / 43,
        measured=lambda: (
            engine.figures(engine.Setup(bubble_um=90.0, gas_percent=2.0)).settle_s / engine.figures(_LARGE).settle_s
        ),
        # Their glass settles as a whole, with its currents, until a millionth of the gas is left; here one bubble rises by itself.
        tolerance=0.06,
        sources=(
            _limerick("a decrease in db from 122 to 90 micron results in an increase in Ts from 43 to 83 seconds"),
        ),
        setting=_setting(bubble_um=90.0, gas_percent=2.0),
    ),
    Case(
        key="film",
        unit="mm",
        expected=_film_by_hand,
        measured=lambda: engine.figures(engine.Setup()).film_mm,
        tolerance=1e-9,
        sources=(_GROWS, _LEAVES, _BUBBLES, _GLASS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="stream",
        unit="mm/s",
        expected=_stream_by_hand,
        measured=lambda: engine.figures(engine.Setup()).stream_mm_s,
        tolerance=1e-9,
        sources=(_EDGE, _BUBBLES, _GLASS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="ready",
        unit="s",
        expected=_ready_by_hand,
        measured=lambda: engine.figures(engine.Setup()).ready_s,
        tolerance=1e-9,
        sources=(_LEAVES, _BUBBLES, _GLASS),
        derived=True,
        setting=_setting(),
    ),
)
