from src.retrieval import reciprocal_rank_fusion, tokenize


def test_rrf_rewards_documents_ranked_high_in_both_lists():
    fused = reciprocal_rank_fusion([["a", "b", "c"], ["b", "a", "d"]], k=60)
    scores = dict(fused)
    assert {fused[0][0], fused[1][0]} == {"a", "b"}
    assert scores["a"] > scores["c"]
    assert scores["b"] > scores["d"]
    assert "d" in scores


def test_rrf_handles_empty_and_duplicate_entries():
    assert reciprocal_rank_fusion([[], []]) == []
    fused = reciprocal_rank_fusion([["a", "a", "b"], []], k=60)
    assert [item for item, _ in fused] == ["a", "b"]
    assert fused[0][1] == 1.0 / 61.0


def test_rrf_weights_and_deterministic_ties():
    fused = reciprocal_rank_fusion([["a"], ["b"]], k=60, weights=[2.0, 1.0])
    assert fused[0][0] == "a"
    tied = reciprocal_rank_fusion([["a", "b"], ["b", "a"]], k=60)
    assert tied[0][1] == tied[1][1]
    assert [x[0] for x in tied] == ["a", "b"]


def test_tokenize_drops_stopwords():
    assert tokenize("What is the cashback on fuel?") == ["cashback", "fuel"]
    assert tokenize("A B C", drop_stop=False) == ["a", "b", "c"]
