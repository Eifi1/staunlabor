"""A picture made of waves: the two worked blocks of the literature number by number; nothing lost
by the change of writing; the steps, the zigzag and the codes of the standard; bits that can be
read back; the refusals, the checks and the figures the page's words name."""

from __future__ import annotations

from functools import cache
from itertools import pairwise
from math import cos, pi, sqrt, tan

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import image_cosines as e
from staunlabor.domain.experiments import image_pictures as p

PICTURES = ("lake", "face", "letters")
BLOCKS = ("wikipedia", "wallace", "edge", "ramp")

# Wikipedia, "JPEG": the strengths G, the whole numbers B and the block that comes back.
G = (
    *(-415.38, -30.19, -61.20, 27.24, 56.12, -20.10, -2.39, 0.46),
    *(4.47, -21.86, -60.76, 10.25, 13.15, -7.09, -8.54, 4.88),
    *(-46.83, 7.37, 77.13, -24.56, -28.91, 9.93, 5.42, -5.65),
    *(-48.53, 12.07, 34.10, -14.76, -10.24, 6.30, 1.83, 1.95),
    *(12.12, -6.55, -13.20, -3.95, -1.87, 1.75, -2.79, 3.14),
    *(-7.73, 2.91, 2.38, -5.94, -2.38, 0.94, 4.30, 1.85),
    *(-1.03, 0.18, 0.42, -2.42, -0.88, -3.02, 4.12, -0.66),
    *(-0.17, 0.14, -1.07, -4.19, -1.17, -0.10, 0.50, 1.68),
)
B = (
    *(-26, -3, -6, 2, 2, -1, 0, 0),
    *(0, -2, -4, 1, 1, 0, 0, 0),
    *(-3, 1, 5, -1, -1, 0, 0, 0),
    *(-3, 1, 2, -1, 0, 0, 0, 0),
    *(1, 0, 0, 0, 0, 0, 0, 0),
    *(0,) * 24,
)
BACK = (
    *(62, 65, 57, 60, 72, 63, 60, 82),
    *(57, 55, 56, 82, 108, 87, 62, 71),
    *(58, 50, 60, 111, 148, 114, 67, 65),
    *(65, 55, 66, 120, 155, 114, 68, 70),
    *(70, 63, 67, 101, 122, 88, 60, 78),
    *(71, 71, 64, 70, 80, 62, 56, 81),
    *(75, 82, 67, 54, 63, 65, 66, 83),
    *(81, 94, 75, 54, 68, 81, 81, 87),
)
# Wallace 1991, figure 10 (b), its first two lines, and (d) as printed.
WALLACE_B = (
    *(235.6, -1.0, -12.1, -5.2, 2.1, -1.7, -2.7, 1.3),
    *(-22.6, -17.5, -6.2, -3.2, -2.9, -0.1, 0.4, -1.2),
)
WALLACE_D = (15, 0, -1, *(0,) * 5, -2, -1, *(0,) * 6, -1, -1, *(0,) * 46)

#: Wallace 1991, §4.5: a colour photograph is "usually indistinguishable from the original" at
#: 1.5 to 2.0 bits a point; its three colours take 24 bits (Wikipedia, "JPEG").
WALLACE_ALIKE = (1.5, 2.0)
COLOUR_BITS = 24


@cache
def _saved(name: str, quality: int) -> e.Result:
    return e.saved(name, quality)


def _size(name: str, quality: int) -> float:
    """What the file's numbers take, in per cent of the picture's 8 bits a point."""
    bits = _saved(name, quality).bits
    assert bits is not None
    return 100 * bits / (e.BITS_A_POINT * len(p.picture(name).samples))


# ── the pictures ─────────────────────────────────────────────────────────────


def test_the_page_opens_with_the_lake_at_quality_50() -> None:
    assert e.Task() == e.Task(picture="lake", way="quality", quality=50, waves=6)
    assert e.result(e.Task()) == _saved("lake", 50)
    assert e.result(e.Task(picture="edge", way="waves", waves=3)) == e.first_waves("edge", 3)


@pytest.mark.parametrize("name", PICTURES)
def test_a_picture_has_432_blocks_of_grey_steps(name: str) -> None:
    whole = p.picture(name)
    assert (whole.width, whole.height) == (192, 144) and len(whole.samples) == 27648
    assert len(e.strengths_of(name)) == 432
    assert all(isinstance(grey, int) and 0 <= grey <= 255 for grey in whole.samples)


def test_the_letters_know_only_two_greys_and_their_dots_fit_a_letter() -> None:
    assert set(p.picture("letters").samples) == {p.INK, p.PAPER} == {24, 240}
    for glyph in p.GLYPHS.values():
        assert len(glyph) == 14 and all(row < 32 for row in bytes.fromhex(glyph))
    assert {letter for text, *_ in p.LINES for letter in text} <= set(p.GLYPHS)
    for text, dot, left, top in p.LINES:
        assert left + dot * (6 * len(text) - 1) <= p.WIDTH and top + 7 * dot <= p.HEIGHT


def test_edge_and_ramp_have_the_same_two_greys_at_their_ends() -> None:
    edge, ramp = p.EXAMPLES["edge"], p.EXAMPLES["ramp"]
    assert edge[:8] == (16, 16, 16, 16, 240, 240, 240, 240)
    assert (ramp[0], ramp[7]) == (16, 240) and {b - a for a, b in pairwise(ramp[:8])} == {32}


# ── the waves ────────────────────────────────────────────────────────────────


def test_the_cosines_out_of_square_roots_are_the_cosines() -> None:
    assert len(e.COSINES) == 32
    for k, value in enumerate(e.COSINES):
        assert value == pytest.approx(cos(k * pi / 16), abs=1e-15)


def test_wikipedias_block_comes_out_number_by_number() -> None:
    strengths = e.forward(p.EXAMPLES["wikipedia"])
    # 56.12 is printed where 56.13 is nearest; the rest agree to their last digit.
    assert strengths == pytest.approx(G, abs=0.0055)
    assert e.rounded(strengths, e.STEPS) == B
    assert e.saved("wikipedia", 50).samples == BACK
    assert sum(number != 0 for number in B) == 20


def test_the_standards_formula_term_by_term_gives_the_same() -> None:
    block = p.EXAMPLES["wallace"]
    for v in range(8):
        for u in range(8):
            scale = (sqrt(0.5) if u == 0 else 1) * (sqrt(0.5) if v == 0 else 1) / 4
            total = sum(
                (block[8 * y + x] - 128) * cos((2 * x + 1) * u * pi / 16) * cos((2 * y + 1) * v * pi / 16)
                for y in range(8)
                for x in range(8)
            )
            assert e.forward(block)[8 * v + u] == pytest.approx(scale * total, abs=1e-10)
    assert e.forward(block)[:16] == pytest.approx(WALLACE_B, abs=0.051)


@pytest.mark.parametrize("name", [*PICTURES, *BLOCKS])
def test_all_64_waves_give_the_picture_back_and_keep_its_squares(name: str) -> None:
    whole = e.first_waves(name, 64)
    assert whole.samples == p.picture(name).samples and whole.error == 0 and whole.bits is None
    greys = sum((grey - 128) ** 2 for grey in p.picture(name).samples)
    waves = sum(s * s for block in e.strengths_of(name) for s in block)
    assert waves == pytest.approx(greys, rel=1e-12)


def test_the_first_wave_is_the_mean() -> None:
    for name in BLOCKS:
        block = p.EXAMPLES[name]
        assert e.forward(block)[0] == pytest.approx(sum(block) / 8 - 1024, abs=1e-9)
        assert set(e.first_waves(name, 1).samples) == {int(sum(block) / 64 + 0.5)}


def test_a_wave_alone_adds_only_itself() -> None:
    for place in range(64):
        alone = tuple(100.0 if k == place else 0.0 for k in range(64))
        assert e.forward(e.inverse(alone)) == pytest.approx(alone, abs=1e-10)


def test_a_hard_edge_needs_the_quick_waves_and_a_ramp_does_not() -> None:
    edge, ramp = (e.strengths_of(name)[0][:8] for name in ("edge", "ramp"))
    for row in (edge, ramp):
        assert [k for k in range(8) if abs(row[k]) > 1e-9] == [1, 3, 5, 7]
    # The page's drawing: 100, 35, 23, 20 % and 100, 10, 3, 0.8 %.
    assert [round(100 * abs(edge[k] / edge[1])) for k in (1, 3, 5, 7)] == [100, 35, 23, 20]
    assert [round(100 * abs(ramp[k] / ramp[1]), 1) for k in (1, 3, 5, 7)] == [100, 10.5, 3.1, 0.8]
    assert abs(edge[7] / edge[1]) == pytest.approx(tan(pi / 16), rel=1e-12)
    assert abs(ramp[7] / ramp[1]) == pytest.approx(tan(pi / 16) ** 3, rel=1e-9)


# ── the rounding and the bits ────────────────────────────────────────────────


def test_the_zigzag_is_the_standards() -> None:
    # T.81, figure A.6, line by line: the number each place has in the row.
    order = [e.ZIGZAG.index(place) for place in range(64)]
    assert order[:16] == [0, 1, 5, 6, 14, 15, 27, 28, 2, 4, 7, 13, 16, 26, 29, 42]
    assert order[-16:] == [21, 34, 37, 47, 50, 56, 59, 61, 35, 36, 48, 49, 57, 58, 62, 63]
    assert sorted(order) == list(range(64))


def test_the_steps_of_a_quality_are_the_independent_jpeg_groups() -> None:
    assert e.steps_at(50) == e.STEPS
    assert e.STEPS[0] == 16 and min(e.STEPS) == 10 and max(e.STEPS) == 121 and e.STEPS[63] == 99
    assert e.steps_at(75)[0] == 8 and e.steps_at(25)[0] == 32 and e.steps_at(100) == (1,) * 64
    assert e.steps_at(1) == (255,) * 64
    # Annex K: "divided by 2"; whole numbers, half a step upwards.
    assert e.steps_at(75) == tuple((step + 1) // 2 for step in e.STEPS)
    for lower, upper in zip(range(1, 100), range(2, 101), strict=True):
        assert all(a >= b for a, b in zip(e.steps_at(lower), e.steps_at(upper), strict=True))


def test_wallaces_printed_numbers_take_his_31_bits_and_the_nearest_ones_34() -> None:
    assert e.block_bits(WALLACE_D, previous=12) == 31
    nearest = e.rounded(e.strengths_of("wallace")[0], e.STEPS)
    assert [k for k in range(64) if nearest[k] != WALLACE_D[k]] == [24] and nearest[24] == -1
    assert e.strengths_of("wallace")[0][24] == pytest.approx(-7.1, abs=0.05)
    assert e.strengths_of("wallace")[0][24] / e.STEPS[24] == pytest.approx(-0.506, abs=0.0005)
    assert _saved("wallace", 50).bits == 34 and p.picture("wallace").previous == 12


def _codes(counts: tuple[int, ...], values: bytes) -> dict[str, int]:
    """T.81, figure C.2: the code words themselves, which the engine never needs."""
    words, code, at = {}, 0, 0
    for bits, count in enumerate(counts, start=1):
        for _ in range(count):
            words[format(code, f"0{bits}b")] = values[at]
            code, at = code + 1, at + 1
        code <<= 1
    return words


def _written(numbers: tuple[int, ...], previous: int) -> str:
    first = {v: w for w, v in _codes(e.FIRST_CODES, bytes(range(12))).items()}
    wave = {v: w for w, v in _codes(e.WAVE_CODES, bytes.fromhex(e.WAVE_VALUES)).items()}

    def amount(number: int) -> str:
        length = abs(number).bit_length()
        return format(number if number > 0 else number + (1 << length) - 1, f"0{length}b") if length else ""

    ordered = [numbers[place] for place in e.ZIGZAG]
    step = ordered[0] - previous
    text, noughts = first[abs(step).bit_length()] + amount(step), 0
    for number in ordered[1:]:
        if number == 0:
            noughts += 1
            continue
        text += wave[0xF0] * (noughts // 16)
        text += wave[16 * (noughts % 16) + abs(number).bit_length()] + amount(number)
        noughts = 0
    return text + (wave[0] if noughts else "")


def test_the_code_words_are_the_standards_and_wallaces_stream_comes_out() -> None:
    wave = {v: w for w, v in _codes(e.WAVE_CODES, bytes.fromhex(e.WAVE_VALUES)).items()}
    assert len(wave) == 162
    # Table K.5.
    assert (wave[0x00], wave[0x01], wave[0x12], wave[0x21]) == ("1010", "00", "11011", "11100")
    assert wave[0x33] == "111111110101" and wave[0x32] == "111110111"
    # Wallace, §7.3.
    assert _written(WALLACE_D, 12) == "0111111011010000000001110001010"


@pytest.mark.parametrize(("name", "quality"), [("lake", 50), ("face", 10), ("letters", 90), ("letters", 100)])
def test_the_bits_counted_are_the_bits_a_file_would_hold(name: str, quality: int) -> None:
    steps, before, text = e.steps_at(quality), 0, 0
    for block in e.strengths_of(name):
        numbers = e.rounded(block, steps)
        text += len(_written(numbers, before))
        before = numbers[0]
    assert text == _saved(name, quality).bits


def test_a_long_run_of_noughts_and_a_block_without_an_end() -> None:
    lone = [0] * 64
    # 62 noughts, then a 1: three times sixteen noughts (11 bits each), then 14 and a one (16 + 1).
    lone[e.ZIGZAG[63]] = 1
    assert e.block_bits(lone) == 2 + 3 * 11 + 16 + 1
    assert e.block_bits([0] * 64) == 2 + 4


# ── what the page says ───────────────────────────────────────────────────────


def test_the_lake_fits_in_a_tenth_and_the_letters_do_not() -> None:
    assert round(_size("lake", 50), 1) == 10.6
    assert round(_size("face", 50), 1) == 6.9
    assert round(_size("letters", 50), 1) == 21.0
    assert [round(100 * _saved(name, 50).share, 1) for name in PICTURES] == [15.6, 9.3, 25.9]
    assert [round(_saved(name, 50).error, 1) for name in PICTURES] == [4.3, 2.7, 5.8]
    # In about a tenth of the space, the letters are three times as far off as the lake.
    assert round(_size("letters", 10), 1) == 9.2 and round(_saved("letters", 10).error, 1) == 12.9
    assert 2.9 < _saved("letters", 10).error / _saved("lake", 50).error < 3.1


def test_of_the_64_numbers_of_a_block_ten_are_left_in_the_lake() -> None:
    left = {name: 64 * _saved(name, 50).share for name in PICTURES}
    assert {name: round(n) for name, n in left.items()} == {"lake": 10, "face": 6, "letters": 17}


def test_half_the_steps_take_a_sixth_of_the_space() -> None:
    assert round(_size("lake", 75), 1) == 16.5


def test_six_waves_are_a_tenth_of_the_numbers_and_the_letters_blur() -> None:
    assert e.first_waves("lake", 6).share == 6 / 64 == 0.09375
    assert [round(e.first_waves(name, 6).error, 1) for name in PICTURES] == [6.4, 4.6, 26.0]


def test_no_setting_of_the_page_takes_more_than_the_picture_itself() -> None:
    for name in (*PICTURES, *BLOCKS):
        sizes = [_size(name, quality) for quality in (1, 10, 25, 50, 75, 90, 100)]
        assert sizes == sorted(sizes) and sizes[0] > 0 and sizes[-1] < 84


def test_even_the_best_quality_rounds() -> None:
    assert all(0 < _saved(name, 100).error < 0.1 for name in PICTURES)


def test_a_colour_photograph_after_wallace_fits_in_a_twelfth_to_a_sixteenth() -> None:
    assert [COLOUR_BITS / bits for bits in WALLACE_ALIKE] == [16, 12]


# ── refusals and checks ──────────────────────────────────────────────────────


def test_what_makes_no_sense_is_refused() -> None:
    for quality in (0, 101):
        with pytest.raises(ValueError, match="quality goes from 1 to 100"):
            e.steps_at(quality)
    for waves in (0, 65):
        with pytest.raises(ValueError, match="1 to 64 waves"):
            e.first_waves("edge", waves)
    for call in (e.forward, e.inverse, e.block_bits):
        with pytest.raises(ValueError, match="a block has 64 numbers"):
            call((1, 2, 3))
    with pytest.raises(ValueError, match="no picture"):
        p.picture("photo")
    with pytest.raises(ValueError, match="no picture"):
        e.result(e.Task(picture="photo"))
    with pytest.raises(ValueError, match="no way"):
        e.result(e.Task(way="zip"))


def test_the_checks_hold() -> None:
    results = checks.results("pixels")
    assert [r.key for r in results] == ["mean", "error", "bits", "squares", "step", "edge"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    values = {r.key: r.expected for r in results}
    assert (values["mean"], values["error"], values["bits"], values["step"]) == (-415.375, 4.875, 34, 8)
    assert values["squares"] == 200537 and round(values["edge"], 1) == 19.9
    assert [r.key for r in results if r.derived] == ["bits", "squares", "edge"]
