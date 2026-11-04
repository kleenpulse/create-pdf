---
name: create-pdf
description: Create a polished, honest PDF (a project brief, one-pager, report, proposal attachment, handout or printable summary) by writing print-ready HTML and rendering it with headless Chromium, then reading the PDF back to check every page. Embeds screenshots and images, labels sample data, and never ships placeholders. Use when the user says "make a PDF", "create a PDF", "turn this into a PDF", "export as PDF", "PDF brief", "one-pager", "supporting document", "printable version", "attach a PDF", or a form asks to upload a .pdf.
license: MIT
---

# Create PDF: Print-Ready HTML, Rendered and Checked

Write the document as one HTML file with print CSS, render it to PDF with headless Chromium, then open the PDF and look at every page before handing it over. HTML gives full control of layout, fonts and images with no new dependencies, and Chromium's print engine is already on almost every machine (Chrome or Edge).

## When to Use

- "Make a PDF of this", "export this as a PDF", "turn the plan into a PDF"
- A one-pager, project brief, proposal attachment, report or handout
- A web form asks for a supporting document in `.pdf`
- A document that needs screenshots of an app beside its text

**Do not use for:**

- Filling in or editing an existing PDF form (that needs a PDF library, not a re-render)
- Long documents with an existing toolchain (LaTeX, Typst, Pandoc): use that toolchain
- Slides: make a deck, or ask what the user wants first

## Core Principle

**A PDF is finished only when you have read it.** Rendering without opening the result ships clipped captions, blank pages, overflowing text and stale placeholders. Read every page of the output (your file-reading tool renders PDFs) and fix what you see before you report it done.

## Rules

1. **One self-contained HTML file.** Images are inlined as data URIs at render time (the script does it), so the PDF never depends on paths. No remote fonts or scripts.
2. **Write for the reader, not the user.** Decide who reads the PDF (reviewers, a client, a team) and match their terms and level of detail. Tell the user in one line who you wrote it for.
3. **Facts must be true and checkable.** Every number, date and claim comes from a source you read (the repo, a web page, the user). Link sources where the reader would want them.
4. **Label anything that isn't real.** Sample, seeded or synthetic data, demo accounts, loopback or local-machine measurements: say so on the page, next to the image or in a clearly visible note. Real names next to invented numbers mislead.
5. **Captions describe only what is visible.** If a screenshot is cropped, the caption must not mention the part that was cut off.
6. **No placeholders in the output.** No `[your name]`, `TODO`, `TBD`, lorem ipsum. If a fact is missing, leave it out or ask; the PDF goes to people who can't ask you.
7. **No new dependencies.** Use a Playwright that is already installed, or the Chrome/Edge binary. Never install a renderer just for this without asking.
8. **Put the output somewhere durable.** Not the system temp folder (cleaners sweep it). Use the place the user names, else next to the source document, and tell them the full path. Check before overwriting a file of the same name.

## What to Keep (Untouchables)

- The user's own wording when they supplied the text: lay it out, don't rewrite it.
- Exact numbers, names, URLs and quotes.
- Legal or licence text, verbatim.

## Method

1. **Gather the content.** The text (written for the reader, Rule 2), the facts with their sources, and any images. For app screenshots, capture them with Playwright at a phone or desktop viewport (`deviceScaleFactor: 2` for sharp print), from a build you can run without disturbing anyone's work in progress.
2. **Write the HTML.** Start from [references/template.html](references/template.html): A4 `@page` with 14 mm margins, `print-color-adjust: exact`, system fonts, `.page` breaks, `.frame` crops for tall screenshots, `.note` for honesty notes. Reference images by relative path.
3. **Render.** From a folder where Playwright may be installed (or pass `--playwright-from <dir>`):

   ```sh
   node <skill-dir>/scripts/html-to-pdf.mjs brief.html brief.pdf
   ```

   The script inlines local images (and fails on any missing one), tries an installed Playwright, then falls back to Chrome, Edge or Chromium's `--print-to-pdf` (`--browser <path>` to choose). It prints which engine it used.

4. **Read the PDF, every page.** Check the Self-Check list below. Fix the HTML and re-render until it passes.
5. **Deliver.** Give the full path, the page count and size, who it is written for, and anything the reader should know (for example, that the dashboard data is sample data).

## Worked Example

**Request:** "The grant form wants supporting documents. Make something." The app isn't deployed yet.

**Done:** a 2-page A4 brief. Page 1: the problem, what the project is, its status, privacy, what the money would fund, the repo link, beside a phone screenshot of a finished test. Page 2: three dashboard screenshots with captions, and a yellow note: "All dashboard numbers are synthetic sample data… The speed test result came from a test server on the same computer."

**Caught on read-back:** the first caption said the screenshot showed "the consent card", but the crop cut it off. The caption was changed to "its grade and plain-language verdicts" and the PDF re-rendered.

## Self-Check Before You Deliver

1. You read every page of the rendered PDF (pass/fail).
2. Search the HTML for `[`, `TODO`, `TBD`, `lorem`, `CHANGE-ME`: zero hits in visible text.
3. Every screenshot showing sample, seeded or local-only data has a visible label or note saying so.
4. Every caption matches what its (cropped) image shows.
5. No page is blank, no text is clipped or runs off a page, and the last page isn't a near-empty orphan.
6. Every number in the PDF traces to a source you read.
7. The output is outside the system temp folder, and you told the user its full path.
