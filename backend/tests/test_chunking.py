from src.chunking import FixedChunker, SemanticChunker, chunk_stats
from src.corpus import Document, load_corpus, metadata_matches


def _doc() -> Document:
    return Document(
        id="demo-001", title="Demo Offer", doc_type="offer",
        metadata={"industry": "logistics", "spend_category": "fuel", "company_size": "small", "offer_type": "fuel", "eligibility": "standard"},
        summary="Demo summary.", sections=[
            ("Offer at a glance", "This demo card earns 4% cashback on fuel up to $40,000 per month. It has a $0 annual fee."),
            ("Eligibility guidance", "Applicants need 12 months of trading history and at least $5,000 in monthly fuel spend."),
            ("Terms and limits", "Fuel cashback applies to qualifying fuel stations. Other purchases earn 1%."),
        ],
        body="body", word_count=50,
    )


def test_semantic_chunker_is_heading_aware():
    chunks = SemanticChunker(max_chars=1100).chunk([_doc()])
    assert len(chunks) == 3
    assert [c.heading for c in chunks] == ["Offer at a glance", "Eligibility guidance", "Terms and limits"]
    assert chunks[0].chunk_id == "demo-001::s0"
    assert chunks[0].text.startswith("Demo Offer — Offer at a glance\n")
    assert all(c.doc_id == "demo-001" for c in chunks)
    assert all(c.metadata["industry"] == "logistics" for c in chunks)


def test_semantic_chunker_splits_oversized_section():
    long_section = " ".join(["This sentence explains a synthetic cashback rule in detail."] * 30)
    doc = _doc()
    doc.sections = [("Long section", long_section)]
    chunks = SemanticChunker(max_chars=300).chunk([doc])
    assert len(chunks) > 1
    assert all(c.heading == "Long section" for c in chunks)
    assert len({c.chunk_id for c in chunks}) == len(chunks)


def test_fixed_chunker_produces_unique_ids_and_smaller_pieces():
    doc = _doc()
    fixed = FixedChunker(chunk_size=160, chunk_overlap=20).chunk([doc])
    semantic = SemanticChunker().chunk([doc])
    assert len(fixed) >= 1
    assert len({c.chunk_id for c in fixed}) == len(fixed)
    assert all(c.chunk_id.startswith("demo-001::f") for c in fixed)
    assert all(len(c.text) <= 400 for c in fixed)
    assert len(fixed) >= len(semantic)  # 160-char fixed chunks split the tiny demo doc more often than 3 sections


def test_real_corpus_loads_100_documents_with_metadata():
    docs = load_corpus()
    assert len(docs) == 100
    assert all(d.metadata["industry"] for d in docs)
    assert all(d.sections for d in docs)
    assert len({d.id for d in docs}) == 100
    types = {d.doc_type for d in docs}
    assert {"offer", "benefit", "industry", "campaign", "eligibility_rule", "policy"} <= types


def test_chunk_stats_and_metadata_filters():
    chunks = SemanticChunker().chunk([_doc()])
    stats = chunk_stats(chunks)
    assert stats["chunks"] == 3
    assert stats["avg_tokens"] > 0
    assert metadata_matches({"company_size": "small"}, {"company_size": "small"})
    assert metadata_matches({"company_size": "all"}, {"company_size": "small"}, allow_all=True)
    assert not metadata_matches({"company_size": "all"}, {"company_size": "small"}, allow_all=False)
    assert not metadata_matches({"industry": "retail"}, {"industry": "logistics"})
