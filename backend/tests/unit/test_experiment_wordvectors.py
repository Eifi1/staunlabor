"""King minus man plus woman against its own text, counted out again here, and every figure its page states.

The page reckons with the browser's port (``simulate/wordvectors.ts``), which ``simulate.test.ts`` holds to this engine.
"""

from __future__ import annotations

import itertools
import json
import math
from collections import Counter
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import word_vectors as engine
from staunlabor.domain.experiments import wordvectors_reckon, wordvectors_score

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wordvectors"
#: Mikolov, Yih and Zweig 2013 (N13-1090), §6 and the abstract: "trained with 320M words of Broadcast News data", "total dimensionality
#: 1600", "The total test set size is 8000", 39.6 % right with 1600 numbers a word, "almost 40%".
PAPER_2013 = {"million_words": 320, "numbers": 1600, "questions": 8000, "right_pct": 39.6}
#: Linzen 2016 (W16-2503), §4: "the nearest neighbor of a∗ − a + b was b in 93% of the cases and a∗ in 5% of the cases".
LINZEN_PCT = (93, 5)


def _like(word: str, **change: object) -> float:
    found = engine.reckon(engine.Setup(**change))  # type: ignore[arg-type]
    return found.likeness[engine.WORDS.index(word)]


def _texts(language: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["wordvectors"]


def test_the_rows_are_the_text_counted() -> None:
    rows = engine.points(0)
    assert len(engine.WORDS) == 9 and len(engine.NEIGHBOURS) == 14
    for word, lines in engine.TEXT.items():
        assert len(lines) == 4 and all(len(set(line.split())) == 3 for line in lines)
        counted = Counter(near for line in lines for near in line.split())
        assert dict(zip(engine.NEIGHBOURS, rows[word], strict=True)) == {n: counted[n] for n in engine.NEIGHBOURS}
        assert set(counted) <= set(engine.NEIGHBOURS)
    king = dict(zip(engine.NEIGHBOURS, rows["king"], strict=True))
    assert (king["crown"], king["throne"], king["mother"]) == (3, 3, 0)


def test_a_line_of_chess_adds_to_the_king_alone() -> None:
    before, after = engine.points(0), engine.points(5)
    assert {word for word in engine.WORDS if before[word] != after[word]} == {"king"}
    assert [y - x for x, y in zip(before["king"], after["king"], strict=True)] == [0] * 11 + [5, 5, 5]


def test_king_minus_man_plus_woman_is_queen() -> None:
    found = wordvectors_reckon(PAGE)
    assert (found.answer, found.first) == ("queen", "queen")
    assert f"{max(found.likeness):.2f}" == "0.88"
    row = dict(zip(engine.NEIGHBOURS, found.target, strict=True))
    assert (row["crown"], row["mother"], row["father"]) == (3, 3, -1)
    rows = engine.points(0)
    crown, mother = engine.NEIGHBOURS.index("crown"), engine.NEIGHBOURS.index("mother")
    assert [rows[word][crown] for word in ("king", "man", "woman")] == [3, 0, 0]
    assert [rows[word][mother] for word in ("king", "man", "woman")] == [0, 0, 3]


def test_what_sets_the_king_apart_from_the_man_is_the_court() -> None:
    rows = engine.points(0)
    apart = {n: k - m for n, k, m in zip(engine.NEIGHBOURS, rows["king"], rows["man"], strict=True)}
    assert sorted(apart, key=lambda n: -apart[n])[:3] == ["crown", "throne", "castle"]


def test_chess_turns_the_answer_to_the_princess_and_then_to_the_pawn() -> None:
    answers = [engine.reckon(engine.Setup(chess=n)).answer for n in range(engine.MOST_CHESS + 1)]
    assert answers == ["queen"] * 3 + ["princess"] + ["pawn"] * 9
    assert _like("queen", chess=3) == pytest.approx(2 / 3, rel=1e-12)
    assert f"{_like('princess', chess=3):.2f}" == "0.70"
    queen = [_like("queen", chess=n) for n in range(engine.MOST_CHESS + 1)]
    assert all(a > b for a, b in itertools.pairwise(queen))


def test_the_score_of_the_three_rules() -> None:
    asked = engine._questions()
    assert len(set(asked)) == len(asked) == 72
    assert wordvectors_score(0) == [67, 50, 32]
    # Each question names four words of the eight, the answer with both changes of trait.
    for a, b, c, d in asked:
        kin = [engine.KIN[word] for word in (a, b, c, d)]
        assert len({a, b, c, d}) == 4 and "pawn" not in (a, b, c, d)
        assert all(w - x + y == z for w, x, y, z in zip(*kin, strict=True))
    # Counted again with the page's own function.
    for rule, right in zip(engine.RULES, engine.score(3), strict=True):
        assert right == sum(engine.reckon(engine.Setup(a, b, c, 3, rule)).answer == d for a, b, c, d in asked)


def test_the_arrows_are_exact_on_the_sheet_and_no_word_moves_off_it() -> None:
    for a, b, c in itertools.permutations(engine.WORDS, 3):
        for chess in (0, 12):
            found = engine.reckon(engine.Setup(a, b, c, chess))
            place = dict(zip(engine.WORDS, found.sheet, strict=True))
            assert place[b] == (0.0, 0.0, 0.0)
            assert max(place[a][2], place[c][2]) < 1e-6 and place[a][1] > 0 and abs(place[c][1]) < 1e-9
            assert found.spot == pytest.approx([p + q for p, q in zip(place[a][:2], place[c][:2], strict=True)])
            rows = engine.points(chess)
            for word in engine.WORDS:
                assert math.hypot(*place[word]) == pytest.approx(math.dist(rows[word], rows[b]))


def test_the_rules_bar_the_words_they_say() -> None:
    asked = ("man", "boy", "prince")
    usual = engine.reckon(engine.Setup(*asked))
    assert (usual.answer, usual.first) == ("king", "man")
    assert engine.reckon(engine.Setup(*asked, rule="open")).answer == "man"
    alone = engine.reckon(engine.Setup(*asked, rule="alone"))
    assert alone.target == engine.points(0)["man"] and alone.first == "man" and alone.answer not in asked
    assert engine.reckon(engine.Setup("girl", "prince", "king")).answer == "princess"


def test_below_naught_the_neighbours_taken_away_outweigh_the_rest() -> None:
    """The caption of the bars; without reckoning no likeness is negative, and naught means no neighbour in common."""
    assert f"{_like('man'):.2f}" == "-0.12"
    for a, b, c in itertools.permutations(engine.WORDS, 3):
        found = engine.reckon(engine.Setup(a, b, c))
        for word, likeness in zip(engine.WORDS, found.likeness, strict=True):
            products = [p * q for p, q in zip(found.target, engine.points(0)[word], strict=True)]
            taken = -sum(p for p in products if p < 0)
            assert (likeness < -1e-9) == (taken > sum(p for p in products if p > 0))
        assert all(engine.points(0)[b][i] > 0 for i, value in enumerate(found.target) if value < 0)
        alone = engine.reckon(engine.Setup(a, b, c, rule="alone"))
        for word, likeness in zip(engine.WORDS, alone.likeness, strict=True):
            shared = any(p and q for p, q in zip(engine.points(0)[a], engine.points(0)[word], strict=True))
            assert (likeness > 1e-9) == shared and likeness >= 0


def test_the_page_quotes_its_sources_and_the_engine() -> None:
    for language in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = _texts(language)
        for figure in ("2013", "1600", "8000", "40"):
            assert figure in words["model"]["history"]
        assert ("3.2" if language == "zh" else str(PAPER_2013["million_words"])) in words["model"]["history"]
        assert str(sum(LINZEN_PCT)) in words["sweet"]["real"]
        assert all(str(n) in words["sweet"]["score"] for n in (72, *engine.score(0)))
        assert "14" in words["model"]["company"] and "14" in words["computed"]["sheet"]
        assert {"king", "pawn"} < set(words["words"]) == set(engine.WORDS)
        assert set(words["near"]) == set(engine.NEIGHBOURS)
    assert 39 < PAPER_2013["right_pct"] < 40


def test_it_refuses_what_it_cannot_reckon() -> None:
    for words in (("king", "king", "man"), ("king", "man", "king"), ("king", "man", "crown")):
        with pytest.raises(ValueError, match="three different words"):
            engine.reckon(engine.Setup(*words))
    for chess in (-1, 13, 1.5, True):
        with pytest.raises(ValueError, match="whole lines of chess"):
            engine.points(chess)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="usual, open or alone"):
        engine.reckon(engine.Setup(rule="none"))  # type: ignore[arg-type]


def test_every_check_holds() -> None:
    found = {result.key: result for result in results("wordvectors")}
    assert list(found) == ["royal", "nothing", "chess", "queen", "flip", "sheet"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [key for key, result in found.items() if result.derived] == ["flip", "sheet"]
    assert [f"{found[key].expected:.3f}" for key in found] == ["0.750", "0.000", "0.779", "0.882", "0.667", "6.782"]
