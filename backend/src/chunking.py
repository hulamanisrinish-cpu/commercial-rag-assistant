"""Two chunking strategies compared in the evaluation.

* FixedChunker: LangChain RecursiveCharacterTextSplitter, 900 characters, 120 overlap.
* SemanticChunker: heading-aware. One chunk per section, with the document title and
  heading as context; oversized sections are split on sentence boundaries.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, asdict
from typing import Iterable

from .corpus import Document

_SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")


@dataclass
class Chunk:
    chunk_id: str
    doc_id: str
    title: str
    doc_type: str
    heading: str | None
    text: str
    metadata: dict[str, str]
    tokens: int
    chunking: str = "semantic"

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict) -> "Chunk":
        return cls(**data)


def _tokens(text: str) -> int:
    return max(1, int(len(text.split()) * 1.3))


def _base_metadata(doc: Document) -> dict[str, str]:
    return {**doc.metadata, "doc_type": doc.doc_type}


def _split_sentences(text: str) -> list[str]:
    return [s.strip() for s in _SENTENCE_RE.split(text.strip()) if s.strip()]


class SemanticChunker:
    """Heading-aware semantic chunker with sentence-boundary splitting."""

    name = "semantic"

    def __init__(self, max_chars: int = 1100):
        self.max_chars = max_chars

    def chunk_document(self, doc: Document) -> list[Chunk]:
        chunks: list[Chunk] = []
        index = 0
        for heading, body in doc.sections:
            prefix = f"{doc.title} — {heading}\n"
            budget = self.max_chars - len(prefix)
            pieces: list[str] = []
            current = ""
            for sentence in _split_sentences(body):
                candidate = (current + " " + sentence).strip()
                if len(candidate) <= budget or not current:
                    current = candidate
                else:
                    pieces.append(current)
                    current = sentence
            if current:
                pieces.append(current)
            # If a single sentence is still too long, hard-wrap it.
            wrapped: list[str] = []
            for piece in pieces:
                while len(piece) > budget > 0:
                    wrapped.append(piece[:budget])
                    piece = piece[budget:]
                if piece:
                    wrapped.append(piece)
            for piece in wrapped:
                text = prefix + piece
                chunks.append(Chunk(
                    chunk_id=f"{doc.id}::s{index}", doc_id=doc.id, title=doc.title,
                    doc_type=doc.doc_type, heading=heading, text=text,
                    metadata=_base_metadata(doc), tokens=_tokens(text), chunking=self.name,
                ))
                index += 1
        if not chunks:
            text = f"{doc.title}\n{doc.body}"
            chunks.append(Chunk(f"{doc.id}::s0", doc.id, doc.title, doc.doc_type, None, text, _base_metadata(doc), _tokens(text), self.name))
        return chunks

    def chunk(self, docs: Iterable[Document]) -> list[Chunk]:
        out: list[Chunk] = []
        for doc in docs:
            out.extend(self.chunk_document(doc))
        return out


class FixedChunker:
    """Fixed-size baseline using LangChain's recursive character splitter."""

    name = "fixed"

    def __init__(self, chunk_size: int = 900, chunk_overlap: int = 120):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self._splitter = None
        try:
            from langchain_text_splitters import RecursiveCharacterTextSplitter
            self._splitter = RecursiveCharacterTextSplitter(
                chunk_size=chunk_size, chunk_overlap=chunk_overlap,
                separators=["\n\n", "\n", ". ", " ", ""], length_function=len,
            )
        except Exception:  # pragma: no cover - fallback when langchain is absent
            self._splitter = None

    def _fallback_split(self, text: str) -> list[str]:
        step = max(1, self.chunk_size - self.chunk_overlap)
        return [text[i:i + self.chunk_size] for i in range(0, len(text), step)]

    def chunk_document(self, doc: Document) -> list[Chunk]:
        lines = [f"# {doc.title}", ""]
        for heading, body in doc.sections:
            lines.extend([f"## {heading}", "", body, ""])
        full_text = "\n".join(lines).strip()
        pieces = self._splitter.split_text(full_text) if self._splitter else self._fallback_split(full_text)
        chunks: list[Chunk] = []
        for i, piece in enumerate(pieces):
            piece = piece.strip()
            if not piece:
                continue
            heading = None
            m = re.search(r"##\s+(.+)", piece)
            if m:
                heading = m.group(1).strip()
            chunks.append(Chunk(
                chunk_id=f"{doc.id}::f{len(chunks)}", doc_id=doc.id, title=doc.title,
                doc_type=doc.doc_type, heading=heading, text=piece,
                metadata=_base_metadata(doc), tokens=_tokens(piece), chunking=self.name,
            ))
        if not chunks:
            chunks.append(Chunk(f"{doc.id}::f0", doc.id, doc.title, doc.doc_type, None, doc.body, _base_metadata(doc), _tokens(doc.body), self.name))
        return chunks

    def chunk(self, docs: Iterable[Document]) -> list[Chunk]:
        out: list[Chunk] = []
        for doc in docs:
            out.extend(self.chunk_document(doc))
        return out


def chunk_stats(chunks: list[Chunk]) -> dict:
    if not chunks:
        return {"chunks": 0, "avg_tokens": 0, "min_tokens": 0, "max_tokens": 0, "avg_chars": 0}
    tok = [c.tokens for c in chunks]
    return {
        "chunks": len(chunks),
        "avg_tokens": round(sum(tok) / len(tok), 1),
        "min_tokens": min(tok),
        "max_tokens": max(tok),
        "avg_chars": round(sum(len(c.text) for c in chunks) / len(chunks), 1),
    }
