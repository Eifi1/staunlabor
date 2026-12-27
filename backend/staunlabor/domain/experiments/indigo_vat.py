"""Dyeing with indigo (the page ``indigo``): dipped into a yellow vat, blue only in the air, darker dip by dip.

**The two forms.** Indigo is blue and does not dissolve. A reducing agent turns it into leuco-indigo, which is yellow and
does; oxygen turns that back, inside the cotton. One molecule of oxygen is counted for each of dye
(``C₁₆H₁₂N₂O₂ + O₂ → C₁₆H₁₀N₂O₂ + H₂O₂``, this module's own balance; were water formed instead, half the oxygen would do).

**A dip** (:func:`moment`). The squeezed yarn carries :data:`PICKUP_L_KG` litres of the vat for each kilogram (US patent
10 619 292: a wet pick-up of 65 to 75 %), and all the dye in them counts as taken up. What is blue already is slowly dissolved
again, ``dm/dt = −m/τ``: the reason why "each cycle is only seconds in duration" (AATCC Review 19-3, 2019). ``τ`` is fitted
to four measured dips of half an hour each (Shin, Cho and Yoo 2010), whose colour levels off after the third.

**The air** (:func:`_turned`). Oxygen dissolves in the wet yarn and wanders inwards; the dye it meets uses it up. So a
border moves from the outside in, as in the shrinking-core model of a cylinder: ``t = c·R²/(4·D·c_O)·(X + (1 − X)·ln(1 − X))``
with ``X`` the share of the cross-section passed. It is done once the border has reached the dyed ring's inner edge. What is
still yellow at the next dip, or at the end, counts as washed out: this model's assumption; on real yarn part of it could still
turn blue.

**The colour** (:func:`_look`). Kubelka and Munk's ``K/S = (1 − R)²/(2R)`` adds up with the dye. Blue indigo's band on
cotton is a lopsided bell at 660 nm on an even floor, fitted to the four L*a*b* readings of the same paper. The yellow's
stands at 407 nm (Buscio and others 2014); its width and strength are assumed. How much K/S a gram of dye per kilogram gives
is chosen, so that eight dips at 2 g/L make a dark denim.

**Wear** (:func:`_bare`). The yarn is rubbed flat from one side; white shows as soon as that is deeper than the dyed ring.

**What it leaves out.** That a longer dip takes up more dye and lets it in deeper, that indigo is drawn to cotton a little,
the reducing agent left in the yarn (it uses oxygen first, so the real yarn turns later), pH and salt, uneven yarn, the weft.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: The vat's liquid on a squeezed yarn, L/kg: the middle of 65 to 75 %.
PICKUP_L_KG = 0.7
#: How slowly the vat dissolves what is blue already, s; fitted to :data:`LONG_DIPS`.
LOSS_S = 1426.0
#: K/S at 660 nm after one to four dips of 30 minutes (Shin, Cho and Yoo 2010, Table 2).
LONG_DIPS: tuple[float, ...] = (5.29, 6.26, 7.15, 7.18)
#: K/S at 660 nm for each gram of blue indigo on a kilogram of yarn: chosen, see above.
SHADE_KG_G = 1.2

#: Indigo's molar mass, g/mol; oxygen in water at 25 °C: how fast it wanders, m²/s, how much dissolves, mol/(m³·atm); its
#: share of the air; a mole of gas at 25 °C and 1 atm, L.
INDIGO_G_MOL = 262.27
OXYGEN_M2_S = 2.10e-9
OXYGEN_MOL_M3_ATM = 1.3
OXYGEN_SHARE = 0.2095
MOLE_L = 24.47
#: Half the thickness of the yarn, µm: assumed, a coarse denim yarn.
YARN_UM = 200.0

#: Indigo's band: its peak, nm, the bell's widths towards blue and red, the floor as a share of the peak; the yellow
#: form's: its peak, its width, and its strength for the same amount of dye.
BLUE_NM = 660.0
BLUE_WIDTHS_NM = (74.0, 20.0)
BLUE_FLOOR = 0.18
YELLOW_NM = 407.0
YELLOW_WIDTH_NM = 35.0
YELLOW_SHARE = 0.5
DAYLIGHT_K = 6500.0
_DAYLIGHT = colour.lamp(DAYLIGHT_K)

#: The ends of what can be set.
MOST_DIPS = 12
DIP_S = (5.0, 1800.0)
AIR_S = (1.0, 180.0)
BATH_G_L = (0.5, 5.0)
RING_UM = (20.0, 200.0)
MOST_WEAR_UM = 200.0


@dataclass(frozen=True)
class Vat:
    #: How often the yarn is dipped, how long each time, s, and how long it hangs in the air after each, s.
    dips: int = 8
    dip_s: float = 10.0
    air_s: float = 60.0
    #: Indigo in the vat, g/L.
    bath_g_l: float = 2.0
    #: How deep the dye gets into the yarn, and how much is rubbed off afterwards, µm.
    ring_um: float = 100.0
    wear_um: float = 0.0

    def __post_init__(self) -> None:
        if isinstance(self.dips, bool) or not isinstance(self.dips, int) or not 1 <= self.dips <= MOST_DIPS:
            raise ValueError(f"the yarn is dipped 1 to {MOST_DIPS} times")
        if not DIP_S[0] <= self.dip_s <= DIP_S[1]:
            raise ValueError("a dip lasts 5 to 1800 s")
        if not AIR_S[0] <= self.air_s <= AIR_S[1]:
            raise ValueError("the yarn hangs in the air for 1 to 180 s")
        if not BATH_G_L[0] <= self.bath_g_l <= BATH_G_L[1]:
            raise ValueError("the vat holds 0.5 to 5 g of indigo per litre")
        if not RING_UM[0] <= self.ring_um <= RING_UM[1]:
            raise ValueError("the dye gets 20 to 200 µm deep")
        if not 0 <= self.wear_um <= MOST_WEAR_UM:
            raise ValueError("0 to 200 µm are rubbed off")


@dataclass(frozen=True)
class Moment:
    #: Which dip, from 1, and whether the yarn is in the vat (``dip``), in the air (``air``) or finished (``done``).
    dip: int
    phase: str
    #: The share of the last dip's dye that has turned blue, and how deep the blue border stands, µm.
    turned: float
    front_um: float
    #: Blue and yellow dye on the yarn, g/kg.
    blue_g_kg: float
    yellow_g_kg: float
    #: The colour of both together on the screen, red, green and blue from 0 to 1; that of the ring outside the border,
    #: where all is blue, and of the ring inside it, where this dip's dye is still yellow.
    colour: tuple[float, float, float]
    outside: tuple[float, float, float]
    inside: tuple[float, float, float]


@dataclass(frozen=True)
class IndigoFigures:
    #: How long one dip needs to turn blue all through, s, and the share that does in the time given.
    blue_s: float
    turned: float
    #: What a dip leaves of the blue already there.
    kept: float
    #: Dye on the finished yarn, g/kg; its K/S at 660 nm, and that of a single dip as long as all of them.
    dye_g_kg: float
    shade: float
    shade_once: float
    #: Its lightness L*, from 0, black, to 100, white, and its colour.
    lightness: float
    colour: tuple[float, float, float]
    #: The share of the yarn's width that shows white once it is worn, and the colour both make together.
    bare: float
    worn_colour: tuple[float, float, float]
    #: Air whose oxygen the dye used, L for a kilogram of yarn; the whole work, min, and the part of it in the air, s.
    air_l_kg: float
    minutes: float
    air_total_s: float


def _reach(share: float) -> float:
    """``X + (1 − X)·ln(1 − X)``: the time until the border has passed the share ``X``, over the whole cylinder's."""
    left = 1 - share
    return share + (left * math.log(left) if left > 0 else 0.0)


def _ring_share(ring_um: float) -> float:
    """The dyed ring's share of the yarn's cross-section."""
    return 1 - (1 - ring_um / YARN_UM) ** 2


def _through_s(bath_g_l: float) -> float:
    """``c·R²/(4·D·c_O)``: how long a yarn dyed right through takes to turn blue."""
    dye = bath_g_l * 1000 / INDIGO_G_MOL
    oxygen = OXYGEN_MOL_M3_ATM * OXYGEN_SHARE
    return dye * (YARN_UM * 1e-6) ** 2 / (4 * OXYGEN_M2_S * oxygen)


def _blue_s(vat: Vat) -> float:
    """How long the ring takes to turn blue."""
    return _through_s(vat.bath_g_l) * _reach(_ring_share(vat.ring_um))


def _turned(vat: Vat, seconds: float) -> float:
    """The share of the ring that is blue after ``seconds`` in the air, by halving."""
    whole = _ring_share(vat.ring_um)
    if seconds >= _blue_s(vat):
        return 1.0
    aim = seconds / _through_s(vat.bath_g_l)
    low, high = 0.0, whole
    for _ in range(60):
        middle = (low + high) / 2
        if _reach(middle) < aim:
            low = middle
        else:
            high = middle
    return low / whole


def _factors(blue_g_kg: float, yellow_g_kg: float) -> list[float]:
    """The share of the light of each wavelength that the dyed cotton throws back."""
    back = []
    for nm in colour.WAVELENGTHS_NM:
        width = BLUE_WIDTHS_NM[0 if nm < BLUE_NM else 1]
        bell = math.exp(-0.5 * ((nm - BLUE_NM) / width) ** 2)
        blue = BLUE_FLOOR + (1 - BLUE_FLOOR) * bell
        yellow = YELLOW_SHARE * math.exp(-0.5 * ((nm - YELLOW_NM) / YELLOW_WIDTH_NM) ** 2)
        ks = SHADE_KG_G * (blue_g_kg * blue + yellow_g_kg * yellow)
        back.append(1 + ks - math.sqrt(ks * ks + 2 * ks))
    return back


def _look(blue_g_kg: float, yellow_g_kg: float, bare: float = 0.0) -> tuple[float, float, float]:
    """The colour in daylight, ``bare`` of it white cotton."""
    light = colour.seen(_DAYLIGHT, _factors(blue_g_kg, yellow_g_kg))
    return colour.on_screen([c + bare * (1 - c) for c in light])


def _lightness(blue_g_kg: float) -> float:
    """``L* = 116·(Y/Y_n)^(1/3) − 16`` of the blue cotton in daylight."""
    light = [s * f for s, f in zip(_DAYLIGHT, _factors(blue_g_kg, 0.0), strict=True)]
    return 116 * (colour.tristimulus(light)[1] / colour.tristimulus(_DAYLIGHT)[1]) ** (1 / 3) - 16


def _bare(ring_um: float, wear_um: float) -> float:
    """The share of the yarn's width that shows the white core, seen from the worn side."""
    core, cut = YARN_UM - ring_um, YARN_UM - wear_um
    return math.sqrt(core * core - cut * cut) / YARN_UM if cut < core else 0.0


def _after(vat: Vat, dips: int) -> float:
    """``m_{n+1} = q·m_n + p·c·X``: the blue dye after so many whole rounds, g/kg."""
    kept = math.exp(-vat.dip_s / LOSS_S)
    fresh = PICKUP_L_KG * vat.bath_g_l * _turned(vat, vat.air_s)
    dye = 0.0
    for _ in range(dips):
        dye = kept * dye + fresh
    return dye


def moment(vat: Vat, seconds: float) -> Moment:
    """The yarn ``seconds`` after the first dip began."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the clock starts at 0")
    round_s = vat.dip_s + vat.air_s
    if seconds >= vat.dips * round_s:
        dye = _after(vat, vat.dips)
        look = _look(dye, 0.0)
        return Moment(vat.dips, "done", 1.0, vat.ring_um, dye, 0.0, look, look, look)
    done = min(vat.dips - 1, int(seconds // round_s))
    into = seconds - done * round_s
    fresh = PICKUP_L_KG * vat.bath_g_l
    before = _after(vat, done) * math.exp(-min(into, vat.dip_s) / LOSS_S)
    turned = _turned(vat, into - vat.dip_s) if into > vat.dip_s else 0.0
    front = YARN_UM * (1 - math.sqrt(1 - turned * _ring_share(vat.ring_um)))
    blue, yellow = before + fresh * turned, fresh * (1 - turned)
    return Moment(
        dip=done + 1,
        phase="dip" if into < vat.dip_s else "air",
        turned=turned,
        front_um=front,
        blue_g_kg=blue,
        yellow_g_kg=yellow,
        colour=_look(blue, yellow),
        outside=_look(before + fresh, 0.0),
        inside=_look(before, fresh),
    )


def figures(vat: Vat) -> IndigoFigures:
    """The page's numbers for ``vat``."""
    turned = _turned(vat, vat.air_s)
    dye = _after(vat, vat.dips)
    fresh = PICKUP_L_KG * vat.bath_g_l * turned
    bare = _bare(vat.ring_um, vat.wear_um)
    return IndigoFigures(
        blue_s=_blue_s(vat),
        turned=turned,
        kept=math.exp(-vat.dip_s / LOSS_S),
        dye_g_kg=dye,
        shade=SHADE_KG_G * dye,
        shade_once=SHADE_KG_G * fresh,
        lightness=_lightness(dye),
        colour=_look(dye, 0.0),
        bare=bare,
        worn_colour=_look(dye, 0.0, bare),
        air_l_kg=vat.dips * fresh / INDIGO_G_MOL * MOLE_L / OXYGEN_SHARE,
        minutes=vat.dips * (vat.dip_s + vat.air_s) / 60,
        air_total_s=vat.dips * vat.air_s,
    )
