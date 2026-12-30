# Csángó Atlas

A dark, responsive annotation studio for reviewing language and provenance. The public dataset contains synthetic examples only. Import private JSON locally for offline review and export a versioned copy without uploading it.

## Public workflow

GitHub Pages serves the static studio from `master`. The `annotation-data` branch holds the authoritative `data/annotations.json`. Public submissions create an issue, and a GitHub Actions workflow validates the bounded changes and commits a new version. Each entry records its revision, reviewer and UTC timestamp. The history is append-only. Concurrent edits are checked against the entry revision.

The floating save button accepts a GitHub token with permission to create issues in this repository, held only in browser memory. Alternatively, it opens a prefilled GitHub issue for the user to submit. GitHub authentication and issue creation are required for public writes. All public annotations are unverified proposals and require independent review before research use.

Enable GitHub Pages with GitHub Actions as its source and allow Actions to write repository contents and issues. Branch protections must permit the normal bot push to `annotation-data`. Never add restricted corpus material to this public repository.

## Local import

Import a JSON array with unique string `id` and `source` fields and optional `translation`, `before` and `after`. A previously exported object with `lexicon`, `entries`, `history` and `version` is also supported. Imported data remains in browser memory and is never submitted to GitHub. Export creates a local versioned JSON file.
