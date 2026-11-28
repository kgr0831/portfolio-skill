# portfolio-skill

A Claude Code skill for building a hiring portfolio deck in Figma (1920×1080 → PDF), plus the matching website, one-page CV and GitHub profile README, at the quality of a human-made business document rather than generic AI output.

It contains a design system, Korean copy rules, page structure, a Figma Plugin API builder (`scripts/deck-lib.js`), PDF merge and split, render-based QA tools and a site sync workflow. The docs are written in Korean.

## Install

```sh
git clone https://github.com/kgr0831/portfolio-skill ~/.claude/skills/portfolio
```

Requirements: the Figma MCP server (for `use_figma`, `download_assets`, `upload_assets`), Python with PyMuPDF (`pip install pymupdf pillow`), and optionally Node with Playwright for the site checks.

## Layout

- `SKILL.md`: when to use the skill, the core rules and the workflow
- `references/`: owner profile checklist, design system, writing rules, Figma notes, publishing, QA brief
- `scripts/`: Figma builder and export, Lucide icons (ISC license), PDF and QA tools, site checks

## License

MIT. `scripts/icons.json` contains Lucide icons (ISC).
