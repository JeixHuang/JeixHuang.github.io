# Victor Shea-Jay Huang — Personal Site

Source for [jeixhuang.github.io](https://jeixhuang.github.io/), built with a zero-dependency Python 3 static pipeline.

## Repository Structure

```text
├── data/site.json                 # Single source of truth (profile, research, news, projects)
├── content/
│   ├── posts/<slug>/              # Published Blog posts & experiments (native HTML or Markdown)
│   └── drafts/                    # Unpublished drafts (strictly excluded from production builds)
├── templates/*.html               # Masthead, footer and controls
├── templates/home/                # Homepage and individual study captions
├── templates/plates/              # Interactive illustrations for the projects archive
├── templates/post-starter/        # Copy-paste rich HTML post starter & interactive showcase
├── assets/
│   ├── css/shared.css             # Local fonts, paper and ink palettes, navigation and cover layout
│   ├── css/home.css               # Illustrated homepage and interactive studies
│   ├── css/folio.css              # Homepage index, filters and pagination
│   ├── js/shared.js               # Language, theme, motion and visible-canvas scheduling
│   ├── js/covers.js               # The animated book and its alternate ASCII landscape
│   ├── js/home/                   # Butterfly, mechanical hand, studies, gallery and controls
│   ├── css/site.css               # Archive, blog and article layout
│   ├── js/site.js                 # Reading progress, TOC, footnotes, citation copy and project video
│   ├── fonts/                     # Self-hosted Newsreader, DM Sans, Geist and their licenses
│   ├── img/                       # Portrait avatar & favicon
│   ├── projects/                  # Active project figures & video poster
│   ├── files/                     # Active project overview diagrams
│   └── videos/                    # SWE-Shift research overview video
├── scripts/
│   ├── build.py                   # Zero-dependency Python 3 static site generator
│   └── check_site.py              # Automated link, layout, SEO, and draft-boundary gate
└── .github/workflows/deploy-gh-pages.yml
```

## Local Build & Preview

No Ruby, Hugo, or Node packages required — only Python 3.9+:

```sh
# 1. Build production site into _site/
python3 scripts/build.py

# 2. Run automated integrity & draft-exclusion checks
python3 scripts/check_site.py _site

# 3. Preview locally
python3 -m http.server 4000 --directory _site
```

To also inspect the rich HTML starter showcase at `/preview/html-post-showcase/` (kept strictly out of production `_site/`):

```sh
python3 scripts/build.py --with-showcase --out _site_preview
python3 scripts/check_site.py _site_preview --allow-showcase
python3 -m http.server 4001 --directory _site_preview
```

## Update the homepage

Edit the profile, research interests and projects in `data/site.json`. The homepage has one Index. Its Blog filter lists published posts, newest first. The Blog link in the masthead opens the full archive at `/blog/`.

- Curate the order, filters and bilingual descriptions in `assets/js/home/folio.js`. All starts with Awesome Robot Use Agent and shows ten entries per page.
- Keep each paper’s complete title and URL in `news[].references`. The build embeds these references, `projects` and the published blog metadata in `#folio-data`. New posts appear in the index automatically.
- For the static fallback, set `featured` on a project, add captions in `home.en` and `home.zh`, and create `templates/home/<home.id>.html`. The fallback follows project order. Templates receive the full title, work URL, slug, work ID, localized summaries, video URL and resource links keyed by lowercase English label.
- The homepage illustrations live in `assets/js/home/folio-*.js`. The project archive uses `templates/plates/<home.id>.html`. Both share the material and motion preferences. Register new illustration scripts in `page_assets()` in `scripts/build.py`.

## Publish a New Rich HTML Post or Experiment in 3 Steps

Blog unifies essays, research notes, open-source experiments, and interactive demos under `content/posts/`.

1. **Copy the starter folder**:
   ```sh
   cp -R templates/post-starter content/posts/my-new-note
   ```
2. **Edit `content/posts/my-new-note/index.html`**:
   - Update the top `<!--meta { ... } -->` JSON block (`title`, `date`, `slug`, `tags`, `tldr`, optional `math: true`, `bilingual: true`, and optional `x_post` for the right-hand companion X card below the sliding TOC).
   - Set the cover once in the metadata. The blog index and article header share the output of `render_post_art()`. The body begins below it.
   - Use `"art": {"style": "book"}` for the animated book. Supply a matching static frame in `cover` for link previews and readers without JavaScript. In a browser with motion paused, export the line drawing with `document.querySelector('.print canvas').toDataURL()`. A descriptive `cover_alt` labels the illustration.
   - The other built-in styles are `aurora`, `manifold`, `ridge`, `prism`, `orbital` and `caustic`. Set the optional palette as in `"art": {"style": "manifold", "palette": "cobalt"}`. With no art settings, the slug determines the SVG. For a custom image or GIF, use `"cover_mode": "image"` and `"cover": "fig.png"`.
   - Drop any GIFs, MP4 clips, PNGs, SVGs, or JSON data directly into `content/posts/my-new-note/` and reference them with `./filename`.
   - Write standard HTML directly — `<canvas>`, `<svg>`, `<video>`, `.viz`, `.media-stage`, `.callout`, `.fn-ref` hover footnotes, and `<script>` blocks render verbatim.
   - *(Prefer plain Markdown? Create `index.md` with YAML frontmatter instead — both formats work seamlessly.)*
3. **Build & verify**:
   ```sh
   python3 scripts/build.py && python3 scripts/check_site.py _site
   ```

## Draft Safety

- Keep works-in-progress inside `content/drafts/` (never scanned by `scripts/build.py`), or mark `"draft": true` in post metadata.
- `scripts/check_site.py` blocks CI deployment if any unpublished draft slug or preview showcase leaks into `_site/`.

## License

Source is distributed under the [CC0-1.0 license](LICENSE). Bundled fonts have their own licenses in [assets/fonts](assets/fonts/). The MindRL poster accompanies the [paper](https://openreview.net/forum?id=gbYg6VGblU). The hand and coastal scene are illustrations. The SWE-Shift chart uses [Table 2](https://arxiv.org/html/2610.32196v1#S4.T2).
