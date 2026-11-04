# create-pdf

Turns content into a clean, honest PDF: print-ready HTML, rendered by headless Chromium, then read back page by page before it ships.

## Install

```bash
npx skills add kleenpulse/create-pdf
```

Works with Claude Code, Codex, Cursor, Copilot, and anything else that reads `SKILL.md`.

## Why this one

Most "make a PDF" attempts stop at rendering. This skill treats reading the result as part of the job: the agent opens every page and fixes clipped captions, blank pages and leftover placeholders before handing it over. It also refuses to let sample data pass as real: screenshots of demo dashboards get a visible label.

## What it does

- Writes one self-contained HTML file from a print-ready template (A4, margins, page breaks, screenshot frames, note boxes)
- Inlines local images so the PDF never depends on file paths
- Renders with an already installed Playwright, or with Chrome, Edge or Chromium's own `--print-to-pdf`
- Reads the PDF back and checks it against a pass/fail list
- Saves it somewhere durable and reports the full path

## What it refuses to do

- Install a renderer or any other dependency without asking
- Ship placeholders such as `[your name]` or `TODO`
- Show sample or synthetic data without saying so
- Write captions that describe what a cropped screenshot doesn't show
- Save the only copy in the system temp folder

## Usage

- "Make a PDF brief of this project for the grant application"
- "Turn this plan into a printable one-pager"
- "The form wants a supporting document. Make a PDF with screenshots"

The renderer can also be run on its own:

```sh
node scripts/html-to-pdf.mjs input.html output.pdf [--playwright-from <dir>] [--browser <path>]
```

## License

MIT
