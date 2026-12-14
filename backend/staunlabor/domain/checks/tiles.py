"""The slanting mortar lines, checked: the filter's null sum on an even patch,
its value in the middle of a grey line between dark tiles worked by hand, the
tilt gone for black and white mortar, gone for stripes and for a chessboard,
and turned round once the mortar is wider than Gregory and Heard saw the
illusion in.

What is measured is what the page computes through its port
(``simulate/tiles.ts``): the filtered picture at a point, :func:`filtered`,
and the model's tilt, :func:`tilt_deg`. The expected values are the sources'
statements, or the Gaussian's share of a strip worked here with the standard
library's ``math.erf``, never the engine's own series.

The sources were fetched on 2026-12-14: Wikipedia's articles from their
wikitext, Gregory and Heard's paper as richardgregory.org publishes it (the
copy Wikipedia links), Nematzadeh and Powers' preprint from arXiv, the
abstracts of Morgan & Moulden and of Earle & Maskell from PubMed.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import cafe_wall as engine

_DOG = Source(
    cite="Wikipedia, “Difference of Gaussians”, §Formulation and §Details and applications",
    url="https://en.wikipedia.org/wiki/Difference_of_Gaussians",
    quote="The difference of Gaussians with variances t_1 < t_2 is the kernel function K_{t_1, t_2} = Φ_{t_1} − "
    "Φ_{t_2} … Because convolution is bilinear, convolving against the difference of Gaussians is equivalent to "
    "applying two different Gaussian blurs and then taking the difference. … the DoG as the difference of two "
    "Multivariate normal distribution has always a total null sum and convolving it with a uniform signal generates "
    "no response.",
)
_ERF = Source(
    cite="Wikipedia, “Error function”, §Applications",
    url="https://en.wikipedia.org/wiki/Error_function",
    quote="The probability for X being in the interval [L_a, L_b] can be derived as Pr[L_a ≤ X ≤ L_b] = "
    "∫_{L_a}^{L_b} 1/(√(2π)σ)·exp(−(x − μ)²/(2σ²)) dx = ½(erf((L_b − μ)/(√2σ)) − erf((L_a − μ)/(√2σ))).",
)
_RATIO = Source(
    cite="Wikipedia, “Difference of Gaussians”, §Details and applications",
    url="https://en.wikipedia.org/wiki/Difference_of_Gaussians",
    quote="The algorithm can also be used to obtain an approximation of the Laplacian of Gaussian when the ratio of "
    "size 2 to size 1 is roughly equal to 1.6.",
)
_LUMINANCE = Source(
    cite="R. L. Gregory & P. Heard, “Border locking and the Café Wall illusion”, Perception 8 (1979) 365, §1.2",
    url="https://www.richardgregory.org/papers/cafe_wall/cafe-wall.pdf",
    quote="(vii) The distortion occurs only when the luminance of the mortar lies between the luminances of the "
    "dark and light tiles, or at least, the mortar is not much darker than the dark or lighter than the light tiles "
    "(figure 3).",
)
_MINOR = Source(
    cite="N. Nematzadeh & D. M. W. Powers, “A Predictive Account of Café Wall Illusions Using a Quantitative "
    "Model”, arXiv:1705.06846 (2017), §3.1.1",
    url="https://arxiv.org/abs/1705.06846",
    quote="By looking at the Mortar-Luminance variations, we see very minor tilt effects for the Black (ML = 0.00; "
    "the Munsterberg pattern) and White (ML = 1.00) mortar patterns, compared to the Grey mortar variations (with "
    "three luminance levels: ML = 0.25, 0.50, 0.75)",
)
_STAGGERED = Source(
    cite="Wikipedia, “Café wall illusion”",
    url="https://en.wikipedia.org/wiki/Caf%C3%A9_wall_illusion",
    quote="The café wall illusion … is a geometrical-optical illusion in which the parallel straight dividing lines "
    "between staggered rows with alternating dark and light rectangles (such as bricks or tiles) appear to be "
    "sloped, not parallel as they really are.",
)
_REVERSE_SHIFT = Source(
    cite="R. L. Gregory & P. Heard, “Border locking and the Café Wall illusion”, Perception 8 (1979) 365, §1.2",
    url="https://www.richardgregory.org/papers/cafe_wall/cafe-wall.pdf",
    quote="(i) The alternate wedge distortions occur in the same directions, at all times, for all observers under "
    "the same viewing conditions; and for all observers the wedge distortions reverse when alternate rows of tiles "
    "are pushed across half a cycle.",
)
_NARROW = Source(
    cite="R. L. Gregory & P. Heard, “Border locking and the Café Wall illusion”, Perception 8 (1979) 365, §1.2 "
    "and §2.1",
    url="https://www.richardgregory.org/papers/cafe_wall/cafe-wall.pdf",
    quote="(xiii) Tile distortion occurs only for narrow mortar lines; they must not subtend more than about 10 min "
    "of arc (at high tile contrast, less at low contrast) or the illusion is lost. … Five accurately parallel strips "
    "of aluminium, 7.5 cm wide and 92 cm long … The viewing distance was 2 m.",
)
_REVERSAL = Source(
    cite="D. C. Earle & S. J. Maskell, “Fraser cords and reversal of the café wall illusion”, Perception 22 "
    "(1993) 383, abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/8378129/",
    quote="Morgan and Moulden have shown that the café wall illusion can be explained by the effects of processing "
    "with a difference-of-Gaussians filter which reveals Fraser twisted cords in the figure. It is deduced that "
    "their account leads to the novel prediction of the reverse tilt illusion if the width of the mortar lines is "
    "suitably increased. This prediction is confirmed by demonstration.",
)

#: The page's wall: half a tile's offset, mid-grey mortar 4 % of a tile wide.
_PAGE = engine.Wall()
#: The mortar where the model's tilt turns round lies between these widths,
#: tile heights (1.26° at the first, −0.44° at the second).
_TURN_BRACKET = (0.05, 0.06)
#: Halvings of that bracket: 2·10⁻⁸ of a tile, far below a minute of arc.
_TURN_HALVINGS = 20


def _strip_by_hand(grey: float, width: float) -> float:
    """The filter in the middle of a mortar line between two dark tiles, far
    from any light one: the line's grey above the tiles' dark, times the share
    of the centre's Gaussian on the strip less the surround's. A Gaussian of
    spread ``σ`` puts ``½(erf(w/(2√2σ)) − erf(−w/(2√2σ))) = erf(w/(2√2σ))`` on a
    strip ``w`` wide about its middle (the strip runs the wall's length, so
    along it everything falls on it)."""
    centre = math.erf(width / (2 * math.sqrt(2) * engine.CENTRE_SIGMA))
    surround = math.erf(width / (2 * math.sqrt(2) * engine.SURROUND_SIGMA))
    return (grey - engine.DARK) * (centre - surround)


def _at_middle(wall: engine.Wall) -> float:
    """The page's filtered picture at the middle of the dark-over-dark stretch,
    on the mortar's middle line: the nearest light tile a quarter of a tile
    away, beyond the surround's reach."""
    return engine.filtered(wall, engine.middle(wall), 0.0)


def _black_and_white() -> float:
    """The wedge between two lines the page shows with black and with white
    mortar, the larger, over the wedge with mid-grey (each twice a tilt)."""
    ends = (engine.figures(engine.Wall(grey=grey)).wedge_deg for grey in (engine.DARK, engine.LIGHT))
    return max(ends) / engine.figures(_PAGE).wedge_deg


def _stripes_and_chessboard() -> float:
    """The larger of the tilts with no offset (stripes) and with a tile's (a chessboard), degrees."""
    return max(abs(engine.tilt_deg(engine.Wall(offset=offset))) for offset in (0.0, 1.0))


def _turn_arcmin() -> float:
    """The mortar's width where the page's tilt turns round, found by halving,
    as the page gives it on Gregory and Heard's wall: tiles 7.5 cm tall from 2 m."""
    lo, hi = _TURN_BRACKET
    width = bisect(lambda w: engine.tilt_deg(engine.Wall(mortar=w)) > 0, lo, hi, _TURN_HALVINGS)
    return engine.figures(engine.Wall(mortar=width)).mortar_arcmin


def _setting(wall: engine.Wall) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the offset, the mortar's grey and its width."""
    return {"offset": wall.offset, "grey": wall.grey, "mortar": wall.mortar}


CASES: tuple[Case, ...] = (
    Case(
        key="uniform",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: _at_middle(engine.Wall(grey=engine.DARK)),
        # Black mortar between black tiles: an even patch as far as the filter
        # reaches. What is left is the sums' rounding, some 10⁻¹⁵.
        tolerance=1e-12,
        sources=(_DOG,),
        setting=_setting(engine.Wall(grey=engine.DARK)),
    ),
    Case(
        key="filter",
        unit="",
        expected=lambda: _strip_by_hand(_PAGE.grey, _PAGE.mortar),
        measured=lambda: _at_middle(_PAGE),
        # The light tiles a quarter of a tile off add nothing (beyond six
        # spreads); the engine's error-function series against math.erf: 10⁻¹⁵.
        tolerance=1e-9,
        sources=(_DOG, _ERF, _RATIO),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="grey",
        unit="",
        expected=lambda: 0.0,
        measured=_black_and_white,
        # The tilt with black or white mortar is under a hundredth of the tilt
        # with mid-grey (0.0075): what is left are specks at the light tiles'
        # corners.
        tolerance=0.01,
        sources=(_LUMINANCE, _MINOR),
        setting=_setting(engine.Wall(grey=engine.DARK)),
    ),
    Case(
        key="stripes",
        unit="°",
        expected=lambda: 0.0,
        measured=_stripes_and_chessboard,
        # Each a mirror image of itself, on a grid mirrored alike: rounding only.
        tolerance=1e-9,
        sources=(_STAGGERED, _REVERSE_SHIFT),
        derived=True,
        setting=_setting(engine.Wall(offset=0.0)),
    ),
    Case(
        key="wide",
        unit="′",
        expected=lambda: 10.0,
        measured=_turn_arcmin,
        # "About 10 min of arc", and the model's filter has one size: a third
        # is allowed. The model's tilt turns round at 7.3′.
        tolerance=1 / 3,
        sources=(_NARROW, _REVERSAL),
        setting=_setting(engine.Wall(mortar=0.06)),
    ),
)
