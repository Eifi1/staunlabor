"""What others do not see, checked: three colours of the screen as an eye without L or without M cones takes them, against
the table of Viénot, Brettel and Mollon (1999); how many women are affected, how many carry one fault and how many two,
reckoned from the men's shares, against Birch's survey and the account of Tait and Carroll.

The paper was read whole, from J. D. Mollon's page. Birch's survey was read as its abstract; the shares of the four kinds
are its figures as Wikipedia lists them. No case is derived. The paper's table holds whole numbers of a computer's 0 to
255, so its cases are held to half of one. The counts of women are given as rounded shares, "about 0.4%", "about 1 in 150"
and "nearly 15%", which sets their tolerances; people do not choose their partners quite at random either.

There is no time loop: the page draws the browser port (``simulate/colourblind.ts``), held to this engine by
``simulate/cases``; what is measured here is what the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour_vision_types as engine

_PAPER = "F. Viénot, H. Brettel, J. D. Mollon, Color Research and Application 24 (1999) 243–252"
_URL_PAPER = "https://vision.psychol.cam.ac.uk/jdmollon/papers/colourmaps.pdf"
_URL_TAIT = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3328350/"
_CITE_TAIT = "D. M. Tait, J. Carroll, Clinical and Experimental Optometry 92 (2009) 356–361"

_TABLE = Source(
    cite=f"{_PAPER}, Table II",
    url=_URL_PAPER,
    quote="DAC values of replacement colourmaps, which allow a designer to check the readability of colour images by "
    "protanopes and deuteranopes. … [standard I 255, J 0, K 0:] protan replacement values Ip, Jp 96, Kp 28; deutan "
    "replacement values Id, Jd 148, Kd 0 … [standard I 0, J 255, K 0:] protan Ip, Jp 241, Kp 0; deutan Id, Jd 217, Kd 61",
)
_RULE = Source(
    cite=f"{_PAPER}, Methods, step 4",
    url=_URL_PAPER,
    quote="The reduction of the normal colour domain to the dichromatic colour domain maintains the fundamental values "
    "corresponding to the existing photopigments, S and M for the protanope, and S and L for the deuteranope.",
)
_BIRCH = Source(
    cite="J. Birch, “Worldwide prevalence of red-green color deficiency”, J. Opt. Soc. Am. A 29 (2012) 313–320, abstract",
    url="https://doi.org/10.1364/josaa.29.000313",
    quote="Large random population surveys show that the prevalence of deficiency in European Caucasians is about 8% in "
    "men and about 0.4% in women",
)
_KINDS = Source(
    cite="Wikipedia, “Congenital red–green color blindness”, §Epidemiology, after Birch 2012",
    url="https://en.wikipedia.org/wiki/Congenital_red%E2%80%93green_color_blindness",
    quote="Rates of congenital red-green color blindness subtypes in males: Dichromacy 2.1%; Deuteranopia 1.1%; "
    "Protanopia 1.0%; Anomalous trichromacy 5.8%; Protanomaly 1.2%; Deuteranomaly 4.6%",
)
_SAME = Source(
    cite=f"{_CITE_TAIT}, abstract",
    url=_URL_TAIT,
    quote="If a woman carries the same type of colour vision defect on each X-chromosome, she herself will be red-green "
    "colour deficient, whereas if she carries opposing defects (protan vs. deutan) on each X chromosome she will be "
    "trichromatic, owing to the process of X-inactivation.",
)
_DOUBLE = Source(
    cite=f"{_CITE_TAIT}, abstract",
    url=_URL_TAIT,
    quote="In addition, about 1 in 150 females are “double carriers”, where both of their X chromosomes have L/M gene "
    "arrays encoding a red-green defect.",
)
_ONE = Source(
    cite=f"{_CITE_TAIT}, abstract",
    url=_URL_TAIT,
    quote="nearly 15% of females are heterozygous carriers of red-green colour deficiency.",
)

_RED: engine.Triple = (1.0, 0.0, 0.0)
_GREEN: engine.Triple = (0.0, 1.0, 0.0)
#: Half a step of the table's whole numbers.
_HALF = 0.5
_PAGE = engine.Setup()


def _stored(light: engine.Triple, eye: str) -> float:
    """Red's share of the colour that stands for ``light``, 0 to 255; green's is the same."""
    return 255 * engine.seen(light, eye)[0]


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its start and what the case changes."""
    out: dict[str, float | str] = {
        "eye": "all",
        "cone": _PAGE.cone,
        "strength": _PAGE.strength,
        "spread": _PAGE.spread,
        "l_share": _PAGE.l_share,
        "m_share": _PAGE.m_share,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="red_no_l",
        unit="",
        expected=lambda: 96.0,
        measured=lambda: _stored(_RED, "no_l"),
        tolerance=_HALF / 96,
        sources=(_TABLE, _RULE),
        setting=_setting(eye="no_l"),
    ),
    Case(
        key="red_no_m",
        unit="",
        expected=lambda: 148.0,
        measured=lambda: _stored(_RED, "no_m"),
        tolerance=_HALF / 148,
        sources=(_TABLE, _RULE),
        setting=_setting(eye="no_m"),
    ),
    Case(
        key="green_no_m",
        unit="",
        expected=lambda: 217.0,
        measured=lambda: _stored(_GREEN, "no_m"),
        tolerance=_HALF / 217,
        sources=(_TABLE, _RULE),
        setting=_setting(eye="no_m"),
    ),
    Case(
        key="women",
        unit="%",
        # 0.022² + 0.057² = 0.373 %, against "about 0.4%".
        expected=lambda: 0.4,
        measured=lambda: 100 * engine.figures(_PAGE).women,
        # One digit is given: 0.35 to 0.45.
        tolerance=0.125,
        sources=(_BIRCH, _KINDS, _SAME),
        setting=_setting(),
    ),
    Case(
        key="carriers",
        unit="%",
        # 2 · 0.079 · 0.921 = 14.55 %, against "nearly 15%".
        expected=lambda: 15.0,
        measured=lambda: 100 * engine.figures(_PAGE).carriers,
        tolerance=0.05,
        sources=(_ONE, _KINDS),
        setting=_setting(),
    ),
    Case(
        key="both",
        unit="%",
        # 0.079² = 0.624 %, one in 160, against "about 1 in 150".
        expected=lambda: 100 / 150,
        measured=lambda: 100 * engine.figures(_PAGE).both,
        tolerance=0.1,
        sources=(_DOUBLE, _KINDS),
        setting=_setting(),
    ),
)
