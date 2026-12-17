# Open dictionary data attribution

This application reads local snapshots of the following open datasets. User recordings,
learning records and search requests are not sent to these projects.

## ECDICT

- Project: https://github.com/skywind3000/ECDICT
- Snapshot: `39cfb9672c0906b63569e0453c2e6abfb9ab182a`
- Data: `ecdict.csv`; English headwords, Chinese glosses, pronunciations, tags,
  inflections and original frequency metadata.
- License: MIT. Copyright (c) 2025 Linwei, as stated in the snapshot's license.
- Full upstream notice: [ECDICT-LICENSE.txt](./ECDICT-LICENSE.txt).
- Changes: normalization, duplicate removal, local indexing, filtering and derived
  search priority. Derived priority is kept separate from original frequency values.

## Wordset / WordNet

- Project: https://github.com/wordset/wordset-dictionary
- Snapshot: `4503bfafbe4556361a296b9d368c18168dfb56c3`
- Data: `allwords_wordset.json.gz`; English meanings, synonyms and source examples.
- Attribution: Wordset, Inc.; Hampton Lintorn Catlin, Michael Lintorn Catlin,
  Justin Lefurjah, and the Wordset contributors. Derived in part from Princeton WordNet 3.0.
- Wordset data: [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/).
- WordNet 3.0: Copyright 2006 by Princeton University. All rights reserved.
- Full upstream notices and disclaimer: [WORDSET-LICENSE.txt](./WORDSET-LICENSE.txt).
- Changes: first-example selection, normalization, matching headwords to ECDICT,
  filtering and automatic topic tags. Source examples are not presented as newly
  authored or guaranteed IELTS answers. Some are fragments rather than full sentences.

The Wordset-derived fields and exampled phrase extract remain available under
CC BY-SA 4.0, with the retained WordNet notices. ECDICT fields retain their MIT notice.
These dataset terms apply to the corresponding data; source attribution is retained
in the API, downloaded data metadata and displayed entries.

## Actual snapshot counts

- 770,611 source ECDICT rows; 770,482 retained English-to-Chinese entries.
- 363,665 retained multiword entries (including compounds and specialist terms).
- 107,951 retained Wordset headwords; 23,761 ECDICT entries paired with a source example.
- 2,412 exampled multiword entries selected for further context filtering.

The full dictionary is not a claim that all entries are suitable for IELTS speaking.
The question hints use a smaller pool, question-specific context and card-wide de-duplication.
These are static historical snapshots, not a live official exam syllabus or band-score list.

The exact source URLs, source-file SHA256 values and build counts are included in
[lexicon-metadata.json](./lexicon-metadata.json). The filtered exampled extract is
[open-phrases.json](./open-phrases.json). It can be regenerated with the local download
and build scripts without executing any upstream repository code.

## Browser sharing adaptation

The shareable preview additionally partitions the public dictionary into English
prefix files, builds a Chinese two-character gloss index, and compresses static
data with gzip. Browser lookup loads the relevant public partitions on demand;
uncached partitions require an internet connection. These transformations retain
the corresponding dataset licenses above. The share package excludes the
original personal app, calendar, recordings, backups and learning records.

## FreeDict / WikDict English–Chinese addition

- Release: 2025.11.23; 26,660 source entries, normalized into 24,785 distinct
  headwords. Duplicate headwords retain their separate senses, not just the first.
- Maintainer/publisher: Karl Bartel; FreeDict and WikDict. Automatically produced
  from Wiktionary via DBnary, as identified in the source TEI header.
- License: Creative Commons Attribution-ShareAlike 3.0 Unported.
- Full notice: [FREEDICT-LICENSE.txt](./FREEDICT-LICENSE.txt).
- Complete corresponding source: [freedict-eng-zho-2025.11.23.tei](./freedict-eng-zho-2025.11.23.tei).
- Source archive and SHA512: recorded in [supplement metadata](../extra-dictionaries/manifest.json).
- Changes: sense extraction, whitespace normalization, merging duplicate headwords
  while retaining senses, English-prefix partitioning and gzip compression.
  FreeDict-derived data remains under CC BY-SA 3.0, separately from the app code.

The Wordset supplement exposes 107,946 normalized English headwords independently
of ECDICT coverage. Definitions, part of speech, examples and synonyms are kept
together under each original sense. Source counts from different dictionaries
are not added together as unique new vocabulary. No copyrighted Cambridge/Oxford
dictionary content is redistributed; usage references link to their public pages.
