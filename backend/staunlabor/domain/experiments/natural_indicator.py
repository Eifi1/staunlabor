"""Red cabbage, blue cabbage (the page ``cabbage``): one dye that loses its hydrogen ions one after
the other, and swallows another part of the light after each of them.

**The four forms** (:data:`FORMS`). Red cabbage's colour is made by a set of close relatives of one dye,
cyanidin with sugars on it. The page takes them as one. In acid it is the red flavylium ion. It
gives off a hydrogen ion at a pKa of about 4 and is purple, a second one at 7.0 to 7.3 and is blue (Fenger,
Robbins, Collins and Dangles, *Int. J. Mol. Sci.* 22 (2021) 4551, on red cabbage's own dyes; the page takes the
middle, 7.15). In lye the ring in its middle opens, and the open form, a chalcone, is yellow. No source read
gives the pH of that last step for cabbage; the page borrows 10.7, measured on a close relative, malvidin with
two sugars (Seco et al., *J. Agric. Food Chem.* 72 (2024) 7497), where the blue form first becomes a colourless
one and that opens within minutes.

**The shares** (:func:`shares`). At each step the ratio of the form without to the form with the hydrogen is
``10^(pH − pKa)`` (Henderson and Hasselbalch); the four shares follow from the three ratios. The last step is
treated the same way, as if the ring opened and closed at once.

**What each form swallows** (:class:`Form`). One bell over the wavenumber for each: its place, its height and its
width to either side. The places: 520 nm for the red form (most of cabbage's dyes, in acid; *Molecules* 23 (2018)
991), 608 nm for the blue one (cabbage's dyes at pH 8; Denish et al., *Science Advances* 7 (2021) eabe7871),
25 nm above the red one for the purple one (Dangles and Fenger, *Molecules* 23 (2018) 1970: "20–30 nm"), 378 nm for
the yellow one (Seco et al.). The heights, L/(mol·cm): 20 000 for the red one, about the middle of the 13 000 to
26 000 that Ahmadiani et al. (*Food Chemistry*, 2016, doi:10.1016/j.foodchem.2015.11.032) measured on cabbage's
dyes at pH 1; 42 000 and 15 000 for the blue and the yellow one, again malvidin's (Seco et al.). **Ours** are the purple one's 13 000 and
all the widths, chosen so that each form alone looks as it is described.

**The colour** (:func:`colour`). What comes through a glass 5 cm wide, by Beer and Lambert, of daylight, as the
eye's three numbers and the screen's (:mod:`colour`).

**The liquids** (:data:`LIQUIDS`). Their pH from Wikipedia's table ("pH"), the middle where it gives a range. The two
sodas are worked out from carbonic acid's two constants (OpenStax, *Chemistry 2e*, §14.5): baking soda takes the
middle of the two pKa, washing soda, 10 g to the litre, sets hydroxide free. The glass is taken to have
the liquid's pH: much liquid, little juice.

**What it leaves out.** Between about pH 3 and 7 water slowly joins the dye and makes a colourless form, so a
real glass pales; the page shows the moment after mixing. The slow decay in lye. The differences
between the relatives and whatever else is in the juice; real juice is green from pH 9 on, more than two units
before the page's. Metals, which turn the dye blue in acid. Bleach, which destroys it.
"""

from __future__ import annotations

import colorsys
import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, on_screen, seen


@dataclass(frozen=True)
class Form:
    """One form's band: where it swallows most, nm; how much there, L/(mol·cm); and how far to the red and to the
    blue side, 1/cm, it still swallows half of that."""

    peak_nm: float
    height: float
    to_red: float
    to_blue: float


#: The pH at which half of a form has gone over into the next one.
PKAS = (4.0, 7.15, 10.7)
#: The forms in the order in which they lose their hydrogen ions.
FORMS: dict[str, Form] = {
    "red": Form(520.0, 20_000.0, 1500.0, 3500.0),
    "purple": Form(545.0, 13_000.0, 1800.0, 2500.0),
    "blue": Form(608.0, 42_000.0, 1800.0, 1800.0),
    "yellow": Form(378.0, 15_000.0, 3500.0, 3500.0),
}

#: The glass, cm across, and the light behind it, K.
GLASS_CM = 5.0
LAMP_K = 6500.0

#: Water's ion product, (mol/L)², and carbonic acid's two constants, mol/L.
KW = 1e-14
CARBONIC = (4.3e-7, 4.7e-11)
#: Washing soda in the page's solution: g/L, and g/mol without its water.
WASHING_G_L = 10.0
WASHING_G_MOL = 105.99

#: The page's bounds: the pH, and the dye in the glass, µmol/L.
PHS = (0.0, 14.0)
STRENGTHS = (5.0, 40.0)

#: The light whose way through the glass the page tells, nm.
TOLD_NM = (430.0, 530.0, 620.0)
#: Where the most swallowed wavelength is looked for, nm: what the eye sees.
VISIBLE_NM = (380, 700)
#: The colour circle cut into words, degrees: up to here it has this name, beyond the last it is red again.
WORDS: tuple[tuple[float, str], ...] = (
    (30.0, "red"),
    (75.0, "yellow"),
    (165.0, "green"),
    (200.0, "turquoise"),
    (255.0, "blue"),
    (325.0, "purple"),
    (360.0, "red"),
)


def baking_soda_ph() -> float:
    """Hydrogen carbonate gives and takes a hydrogen ion alike: ``(pK₁ + pK₂)/2``, however much is dissolved."""
    return -math.log10(CARBONIC[0] * CARBONIC[1]) / 2


def washing_soda_ph() -> float:
    """Carbonate takes hydrogen ions from the water: ``x²/(c − x) = Kw/K₂`` for the hydroxide ``x`` it leaves."""
    kb = KW / CARBONIC[1]
    c = WASHING_G_L / WASHING_G_MOL
    x = (math.sqrt(kb * kb + 4 * kb * c) - kb) / 2
    return -math.log10(KW / x)


#: What the page pours in, by its pH.
LIQUIDS: dict[str, float] = {
    "lemon": 2.2,
    "vinegar": 2.5,
    "water": 7.0,
    "sea": 7.95,
    "baking": baking_soda_ph(),
    "ammonia": 11.25,
    "washing": washing_soda_ph(),
    "lye": 14.0,
}


@dataclass(frozen=True)
class Setup:
    """The glass on the table: its pH, and how much dye is in it, µmol/L."""

    ph: float = 2.5
    strength_umol_l: float = 20.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.ph) and PHS[0] <= self.ph <= PHS[1]):
            raise ValueError(f"the pH is {PHS[0]:g} to {PHS[1]:g}")
        if not (math.isfinite(self.strength_umol_l) and STRENGTHS[0] <= self.strength_umol_l <= STRENGTHS[1]):
            raise ValueError(f"the glass holds {STRENGTHS[0]:g} to {STRENGTHS[1]:g} µmol/L of dye")


@dataclass(frozen=True)
class CabbageFigures:
    """The page's numbers: each form's share, in :data:`FORMS`' order; the colour on the screen, its place on the
    colour circle in degrees and its word; the wavelength swallowed most; and the share of the light that comes
    through at each of :data:`TOLD_NM`."""

    shares: tuple[float, ...]
    colour: tuple[float, float, float]
    hue_deg: float
    word: str
    most_nm: int
    passes: tuple[float, ...]


def shares(ph: float) -> tuple[float, ...]:
    """Every form's share at ``ph``: ``10^(pH − pKa)`` of the next to each, and all together 1."""
    amounts = [1.0]
    for pka in PKAS:
        amounts.append(amounts[-1] * 10 ** (ph - pka))
    whole = sum(amounts)
    return tuple(amount / whole for amount in amounts)


def swallows(form: Form, nm: float) -> float:
    """How strongly a form swallows light of ``nm``, L/(mol·cm)."""
    away = 1e7 / nm - 1e7 / form.peak_nm
    return form.height * 2 ** -((away / (form.to_blue if away > 0 else form.to_red)) ** 2)


def absorbance(parts: Sequence[float], strength_umol_l: float, nm: float) -> float:
    """``A = c·ℓ·Σ xᵢ·εᵢ``: the powers of ten by which the glass weakens light of ``nm``."""
    mixed = sum(x * swallows(form, nm) for x, form in zip(parts, FORMS.values(), strict=True))
    return strength_umol_l * 1e-6 * GLASS_CM * mixed


def colour(parts: Sequence[float], strength_umol_l: float) -> tuple[float, float, float]:
    """Daylight's colour on the screen behind the glass, with so much of each form in it."""
    passed = [10 ** -absorbance(parts, strength_umol_l, nm) for nm in WAVELENGTHS_NM]
    return on_screen(seen(lamp(LAMP_K), passed))


def word(hue_deg: float) -> str:
    """The name of a place on the colour circle."""
    return next(name for end, name in WORDS if hue_deg <= end)


def figures(setup: Setup) -> CabbageFigures:
    """Everything the page says about one glass."""
    parts = shares(setup.ph)
    shown = colour(parts, setup.strength_umol_l)
    hue = 360 * colorsys.rgb_to_hls(*shown)[0]
    first, last = VISIBLE_NM
    return CabbageFigures(
        shares=parts,
        colour=shown,
        hue_deg=hue,
        word=word(hue),
        most_nm=max(range(first, last + 1), key=lambda nm: absorbance(parts, 1.0, nm)),
        passes=tuple(10 ** -absorbance(parts, setup.strength_umol_l, nm) for nm in TOLD_NM),
    )
