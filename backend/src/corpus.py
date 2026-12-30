"""Load and filter the synthetic Markdown corpus."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .config import CORPUS_DIR


@dataclass
class Document:
    id: str
    title: str
    doc_type: str
    metadata: dict[str, str]
    summary: str
    sections: list[tuple[str, str]] = field(default_factory=list)
    body: str = ""
    word_count: int = 0

    def __getitem__(self, key: str) -> Any:
        return getattr(self, key)

    def to_card(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "doc_type": self.doc_type,
            "summary": self.summary,
            "metadata": self.metadata,
            "word_count": self.word_count,
        }


def _parse_frontmatter(text: str) -> tuple[dict[str, str], str]:
    if not text.startswith("---"):
        return {}, text
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}, text
    meta: dict[str, str] = {}
    for line in parts[1].strip().splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            meta[key.strip()] = value.strip()
    return meta, parts[2].strip()


def _parse_sections(body: str) -> list[tuple[str, str]]:
    sections: list[tuple[str, str]] = []
    current_heading: str | None = None
    buffer: list[str] = []
    for line in body.splitlines():
        if line.startswith("## "):
            if current_heading is not None:
                sections.append((current_heading, "\n".join(buffer).strip()))
            current_heading = line[3:].strip()
            buffer = []
        elif current_heading is not None:
            buffer.append(line)
    if current_heading is not None:
        sections.append((current_heading, "\n".join(buffer).strip()))
    return [(h, b) for h, b in sections if b]


def parse_document(text: str) -> Document:
    meta, body = _parse_frontmatter(text)
    if not meta.get("id"):
        raise ValueError("document is missing frontmatter id")
    metadata = {
        "industry": meta.get("industry", "all"),
        "spend_category": meta.get("spend_category", "general"),
        "company_size": meta.get("company_size", "all"),
        "offer_type": meta.get("offer_type", "general"),
        "eligibility": meta.get("eligibility", "general"),
    }
    return Document(
        id=meta["id"],
        title=meta.get("title", meta["id"]),
        doc_type=meta.get("doc_type", "guide"),
        metadata=metadata,
        summary=meta.get("summary", ""),
        sections=_parse_sections(body),
        body=body,
        word_count=len(text.split()),
    )


def load_corpus(corpus_dir: Path | str = CORPUS_DIR) -> list[Document]:
    corpus_dir = Path(corpus_dir)
    docs: list[Document] = []
    for path in sorted(corpus_dir.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        try:
            docs.append(parse_document(text))
        except Exception as exc:  # pragma: no cover - defensive
            print(f"[corpus] skipped {path.name}: {exc}")
    return docs


def metadata_matches(metadata: dict[str, str], filters: dict[str, str | None] | None, allow_all: bool = True) -> bool:
    """Apply metadata filters.

    allow_all=True treats a document tagged "all" as applicable to any value in
    that field (used for retrieval and recommendations). allow_all=False is a
    strict facet filter (used by the Corpus Explorer).
    """
    if not filters:
        return True
    for key, value in filters.items():
        if value in (None, "", "all"):
            continue
        actual = metadata.get(key)
        if actual == value:
            continue
        if allow_all and actual == "all" and key != "doc_type":
            continue
        return False
    return True


def corpus_stats(docs: list[Document]) -> dict:
    by_type: dict[str, int] = {}
    for d in docs:
        by_type[d.doc_type] = by_type.get(d.doc_type, 0) + 1
    return {"documents": len(docs), "by_type": dict(sorted(by_type.items())), "words": sum(d.word_count for d in docs)}
