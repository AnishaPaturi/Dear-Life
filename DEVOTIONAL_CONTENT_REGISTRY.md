# Devotional Content Registry

## Registry status

**No devotional content registry or Hanuman Chalisa module was found in the
audited repository.** No text, transliteration, meaning, translation,
recording, timing data, or licensing claim is added by this audit.

The complete traditional text and language variants must not be generated from
memory or published until an editor verifies an exact edition against a
reliable source and documents the source/rights. No source was independently
verified during this Phase 0 repository audit.

## Required content record

| Field | Requirement |
|---|---|
| `contentId` | Stable, unique identifier for the exact text/edition |
| `title` | Human-reviewed title, with script-safe display |
| `contentType` | Original text, transliteration, meaning, translation, or audio |
| `language` / `script` | Verified language and writing system; distinguish language from script |
| `edition` / `version` | Exact textual edition and reviewed content version |
| `text` | Complete text with source-preserving verse segmentation |
| `sourceName` / `sourceUrl` | Reliable source citation and retrieval date |
| `translator` | Named translator where applicable |
| `rightsStatus` / `rightsEvidence` | Public-domain basis, original authorship, or license terms |
| `reviewStatus` / `reviewedBy` | Publication gate and qualified human verification |
| `audioAsset` / `audioRights` | Optional asset reference, performer, license, and offline-use rights |
| `timings` | Optional verified verse timestamps; omit when synchronization is unverified |
| `offlineAllowed` | Explicitly authorized offline caching decision |

## Publication safeguards

- Keep traditional Devanagari text distinct from transliteration and
  interpretive meaning/translation.
- Verify opening/closing dohas and all 40 chaupais against the named edition.
- Review Telugu rendering and translations independently; do not assume script
  conversion is a reliable translation.
- Preserve verse order and punctuation; include text size, line spacing, and
  script-support tests before release.
- Audio starts only on user action. No commercial recording, download, or
  background playback without verified rights.
- A page open, audio start, or animation does not create a completed devotional
  record. Completion requires an explicit user action.

**Current classification:** Missing; external source, translation, audio-rights,
editorial verification, and implementation gates are open.
