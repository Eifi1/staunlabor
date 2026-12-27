"""Two metres in a cell (the page ``dnathread``): how long the DNA of one cell nucleus is, how it fits in, how much it holds.

All the double helices of a nucleus are taken as one smooth, straight thread; in a human cell they are 46 pieces.

**The length.** One turn of the helix is 3.4 nm long (Wikipedia, "DNA": "34 Å") and has 10.4 pairs of letters, so a pair is
3.4/10.4 = 0.327 nm. With it Piovesan and others (BMC Res. Notes 12, 106, 2019) come to 206.62 ± 1.99 cm for the 6.32·10⁹
pairs of a human cell, the mean of women and men; the ±1 % are the uncertainty of the 10.4.

**The room.** The thread is a cylinder 2 nm across ("Nucleic acid double helix": "20 Å"), the nucleus a ball: ``s = 3d²L/(2D³)``
of it is thread. Threads side by side fill at most ``π/(2√3) = 0.907`` ("Circle packing"): a nucleus must be that wide at
least. It is a bound, not how the cell packs.

**The writing.** Four letters are two bits a pair, as the second strand follows from the first. A cell has two sets, one from
each parent, nearly alike. The compact disc is the usual one of 650 MiB.

**The spools.** About one nucleosome for every 200 pairs ("Nucleosome").

**All threads.** 3·10¹² cells with a nucleus in a grown human (Sender, Fuchs and Milo, PLoS Biol. 14, e1002533, 2016).

**Left out**: the proteins and the water, which need room too; the DNA of the mitochondria; how the thread is folded, read,
copied and mended; what the letters mean.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A turn of the double helix, nm, and the pairs of letters in it; its thickness, nm.
TURN_NM = 3.4
PAIRS_A_TURN = 10.4
THICK_NM = 2.0
#: Pairs of letters for each nucleosome, with the piece between two.
PAIRS_A_SPOOL = 200.0
#: Threads of one thickness side by side fill at most this share of the room.
PACKED = math.pi / (2 * math.sqrt(3))
#: What a compact disc holds, bytes, and what a pair of letters does, bits.
DISC_BYTES = 650 * 2**20
BITS_A_PAIR = 2.0
#: Cells with a nucleus in a grown human, and the mean distance from the Earth to the Sun, m.
CELLS = 3.0e12
AU_M = 149_597_870_700.0
#: How wide the football is that the page blows the nucleus up to, m.
FOOTBALL_M = 0.22
#: The bounds: letters in thousand million pairs, the nucleus in µm.
LETTERS_BN = (0.01, 400.0)
NUCLEUS_UM = (1.0, 40.0)


@dataclass(frozen=True)
class Thread:
    """The page's cell; its start a human's, the thread still inside."""

    #: Pairs of letters in the nucleus, both sets, in thousand millions.
    letters_bn: float = 6.32
    #: The nucleus across.
    nucleus_um: float = 6.0
    #: The share of the thread that has been pulled out.
    pulled: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.letters_bn, LETTERS_BN, "a nucleus here holds 0.01 to 400 thousand million pairs of letters"),
            (self.nucleus_um, NUCLEUS_UM, "a nucleus here is 1 to 40 µm across"),
            (self.pulled, (0.0, 1.0), "between none and all of the thread is pulled out"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class ThreadFigures:
    length_m: float
    #: What has been pulled out, and what stood on it, in compact discs.
    out_m: float
    out_discs: float
    #: One of the two sets of letters, in compact discs.
    set_discs: float
    #: The thread's volume as a share of the nucleus's; above one it does not go in.
    share: float
    #: The narrowest nucleus the thread could lie in, side by side without a gap.
    narrowest_um: float
    spools_mn: float
    #: The nucleus as wide as a football: the thread's length and its thickness.
    football_km: float
    football_mm: float
    #: The threads of all cells with a nucleus end to end, in distances from the Earth to the Sun.
    all_au: float


def figures(thread: Thread) -> ThreadFigures:
    """The page's numbers for one cell."""
    pairs = thread.letters_bn * 1e9
    length = pairs * TURN_NM / PAIRS_A_TURN * 1e-9
    nucleus = thread.nucleus_um * 1e-6
    # 3d²L/2 is the thread's volume, as the third power of the ball it would fill.
    cube = 1.5 * (THICK_NM * 1e-9) ** 2 * length
    discs = pairs * BITS_A_PAIR / 8 / DISC_BYTES
    larger = FOOTBALL_M / nucleus
    return ThreadFigures(
        length_m=length,
        out_m=thread.pulled * length,
        out_discs=thread.pulled * discs,
        set_discs=discs / 2,
        share=cube / nucleus**3,
        narrowest_um=1e6 * (cube / PACKED) ** (1 / 3),
        spools_mn=pairs / PAIRS_A_SPOOL / 1e6,
        football_km=length * larger / 1000,
        football_mm=THICK_NM * 1e-6 * larger,
        all_au=CELLS * length / AU_M,
    )
