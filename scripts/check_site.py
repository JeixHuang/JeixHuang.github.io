#!/usr/bin/env python3
"""Automated quality gate for the built JeixHuang.github.io static site.

Verifies links, anchors, duplicate DOM IDs, dynamic data parity with data/site.json,
a single homepage index, full fallback titles, consistent blog covers, SWE-Shift video,
SEO/favicon hygiene, XML/JSON feeds, and strict
dynamic draft/showcase exclusion.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple
from urllib.parse import unquote, urljoin, urlparse


REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = REPO_ROOT / "data" / "site.json"
DRAFTS_DIR = REPO_ROOT / "content" / "drafts"
POSTS_DIR = REPO_ROOT / "content" / "posts"

HOST = "https://jeixhuang.github.io"
NETLOC = "jeixhuang.github.io"
BASELINE_DRAFT_SLUGS = (
    "mindrl-reward-interface",
    "late-may-vla-wam-world-model-reading-list-vol-1",
)
FOLIO_ASSETS = (
    "/assets/css/folio.css",
    "/assets/js/home/folio-art.js",
    "/assets/js/home/folio-play.js",
    "/assets/js/home/folio-extra.js",
    "/assets/js/home/folio.js",
)
ARCHIVE_STUDIES = {f"/assets/js/home/{name}.js" for name in ("coast", "studio", "agent", "mindrl")}


def _slugify(text: str) -> str:
    plain = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "-", text.strip().lower())
    return re.sub(r"-{2,}", "-", plain).strip("-")


def _extract_bundle_meta(bundle_dir: Path) -> Dict[str, Any]:
    meta: Dict[str, Any] = {}
    meta_file = bundle_dir / "meta.json"
    if meta_file.exists():
        try:
            meta.update(json.loads(meta_file.read_text(encoding="utf-8")))
        except json.JSONDecodeError:
            pass

    for fname in ("index.html", "index.md"):
        src = bundle_dir / fname
        if not src.exists():
            continue
        raw = src.read_text(encoding="utf-8")
        m_json = re.match(r"^\s*<!--\s*meta\s*(\{.*?\})\s*-->", raw, flags=re.S)
        m_yaml = re.match(r"^\s*---\s*\n(.*?)\n---", raw, flags=re.S)
        if m_json:
            try:
                meta.update(json.loads(m_json.group(1)))
            except json.JSONDecodeError:
                pass
        elif m_yaml:
            for line in m_yaml.group(1).splitlines():
                line = line.strip()
                if not line or line.startswith("#") or ":" not in line:
                    continue
                k, v = line.split(":", 1)
                k, v = k.strip(), v.strip()
                if v.lower() == "true":
                    meta[k] = True
                elif v.lower() == "false":
                    meta[k] = False
                else:
                    meta[k] = v.strip("\"'")
        break
    return meta


def discover_forbidden_draft_slugs() -> Set[str]:
    """Combine baseline draft slugs with all drafts in content/drafts/ and draft:true posts."""
    slugs: Set[str] = set(BASELINE_DRAFT_SLUGS)

    if DRAFTS_DIR.exists():
        for entry in DRAFTS_DIR.iterdir():
            if not entry.is_dir() or entry.name.startswith("."):
                continue
            meta = _extract_bundle_meta(entry)
            slug = str(meta.get("slug") or _slugify(entry.name)).strip()
            if slug:
                slugs.add(slug)

    if POSTS_DIR.exists():
        for entry in POSTS_DIR.iterdir():
            if not entry.is_dir() or entry.name.startswith("."):
                continue
            meta = _extract_bundle_meta(entry)
            if bool(meta.get("draft", False)):
                slug = str(meta.get("slug") or _slugify(entry.name)).strip()
                if slug:
                    slugs.add(slug)

    return slugs


def expected_index_posts(posts: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Match the public feed, plus the localized text omitted from that feed."""
    translations = {}
    for bundle in POSTS_DIR.iterdir():
        if bundle.is_dir() and not bundle.name.startswith("."):
            meta = _extract_bundle_meta(bundle)
            if not meta.get("draft"):
                translations[meta.get("slug") or _slugify(bundle.name)] = meta

    entries = []
    for post in sorted(posts, key=lambda p: (p["date"], p["slug"]), reverse=True):
        meta = translations.get(post["slug"], {})
        date = dt.date.fromisoformat(post["date"])
        entries.append({
            **{k: post[k] for k in ("slug", "permalink", "title", "summary", "date", "reading_minutes")},
            "title_zh": str(meta.get("title_zh") or ""),
            "summary_zh": str(meta.get("summary_zh") or ""),
            "cover_url": post["cover"],
            "date_en": f"{date:%b} {date.day}, {date.year}",
            "date_zh": f"{date.year} 年 {date.month} 月 {date.day} 日",
        })
    return entries


class PageInspector(HTMLParser):
    def __init__(self, text: str) -> None:
        super().__init__()
        self.ids: Set[str] = set()
        self.duplicate_ids: List[str] = []
        self.refs: List[str] = []
        self.classes: List[str] = []
        self.h1_count: int = 0
        self.navigation: List[Tuple[str, str]] = []
        self.headings: List[Tuple[str, str]] = []
        self.in_navigation = False
        self.in_heading = False
        self.link_url = ""
        self.link_text = ""
        self.featured: List[str] = []
        self.folio_data = ""
        self.in_folio_data = False
        self.covers: Dict[str, List[str]] = {}
        self.active_cover = ""
        self.videos: List[Dict[str, str]] = []
        self.icons: List[Dict[str, str]] = []
        self.meta_images: List[Tuple[str, str]] = []
        self.feed(text)

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, str]]) -> None:
        attr_map = {k: (v if v is not None else "") for k, v in attrs}
        # Covers contain only canvas, image and SVG elements. Compare their full
        # start tags across routes, including dimensions, palette, path data and URLs.
        if tag == "div" and "data-post" in attr_map and "data-art" in attr_map:
            self.active_cover = attr_map["data-post"]
            self.covers.setdefault(self.active_cover, [])
        if self.active_cover:
            self.covers[self.active_cover].append(self.get_starttag_text())
        el_id = attr_map.get("id", "")
        if el_id:
            if el_id in self.ids:
                self.duplicate_ids.append(el_id)
            else:
                self.ids.add(el_id)
        if "class" in attr_map:
            self.classes.extend(attr_map["class"].split())
        if tag == "h1":
            self.h1_count += 1
        elif tag == "script" and el_id == "folio-data" and attr_map.get("type") == "application/json":
            self.in_folio_data = True
        elif tag == "nav" and "navigation" in attr_map.get("class", "").split():
            self.in_navigation = True
        elif tag == "h3":
            self.in_heading = True
        elif tag == "a" and (self.in_navigation or self.in_heading):
            self.link_url = attr_map.get("href", "")
            self.link_text = ""
        elif tag == "article" and "data-project" in attr_map:
            self.featured.append(attr_map["data-project"])
        elif tag == "video":
            self.videos.append(attr_map)
        elif tag == "link" and "icon" in attr_map.get("rel", "").split():
            self.icons.append(attr_map)
        elif tag == "meta":
            key = attr_map.get("property") or attr_map.get("name") or ""
            if key in ("og:image", "twitter:image"):
                self.meta_images.append((key, attr_map.get("content", "")))

        for ref_attr in ("href", "src", "poster"):
            if ref_attr in attr_map:
                self.refs.append(attr_map[ref_attr])

    def handle_data(self, data: str) -> None:
        if self.link_url:
            self.link_text += data.strip()
        if self.in_folio_data:
            self.folio_data += data

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self.link_url:
            links = self.navigation if self.in_navigation else self.headings
            links.append((self.link_url, self.link_text))
            self.link_url = ""
        elif tag == "nav":
            self.in_navigation = False
        elif tag == "h3":
            self.in_heading = False
        elif tag == "script":
            self.in_folio_data = False
        if tag == "div":
            self.active_cover = ""


def check_site(root: Path, allow_showcase: bool = False) -> Tuple[List[str], Dict[str, int]]:
    errors: List[str] = []
    if not root.exists():
        return [f"Output directory does not exist: {root}"], {}

    site_data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    references = [item for item in site_data.get("news", []) if item.get("references")]
    expected_projects = len(site_data.get("projects", []))
    if not references:
        errors.append("data/site.json: missing paper references")
    if expected_projects < 1:
        errors.append("data/site.json: expected at least 1 project item")

    pages: Dict[Path, PageInspector] = {}
    for html_path in sorted(root.rglob("*.html")):
        pages[html_path] = PageInspector(html_path.read_text(encoding="utf-8"))

    # 1. Duplicate DOM IDs, internal links, media assets, fragment anchors, and zero /publications/
    for path, page in pages.items():
        rel = str(path.relative_to(root))
        folio_assets = tuple(urlparse(ref).path for ref in page.refs if urlparse(ref).path in FOLIO_ASSETS)
        if folio_assets != (FOLIO_ASSETS if rel == "index.html" else ()):
            errors.append(f"{rel}: expected ordered folio assets on the homepage only")
        for dup_id in sorted(set(page.duplicate_ids)):
            errors.append(f"{rel}: duplicate DOM id=\"{dup_id}\"")

        base = f"{HOST}/{rel}"
        for ref in page.refs:
            if not ref:
                errors.append(f"{rel}: empty URL reference")
                continue
            if "/publications/" in ref:
                errors.append(f"{rel}: forbidden legacy /publications/ reference ({ref})")
            parsed = urlparse(urljoin(base, ref))
            if parsed.scheme not in ("http", "https") or parsed.netloc != NETLOC:
                continue
            target = root / unquote(parsed.path).lstrip("/")
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                errors.append(
                    f"{rel}: broken internal target {ref} -> "
                    f"{target.relative_to(root) if str(target).startswith(str(root)) else target}"
                )
            elif parsed.fragment and target in pages:
                frag = unquote(parsed.fragment)
                if frag not in pages[target].ids:
                    errors.append(f"{rel}: missing fragment #{frag} in {target.relative_to(root)}")

    if (root / "publications").exists():
        errors.append("publications/ directory must not exist in built output")

    # 2. Primary routes share a masthead, local fonts and controls.
    primary_routes = (
        "index.html",
        "projects/index.html",
        "blog/index.html",
        "blog/why-the-blog/index.html",
        "404.html",
    )
    for route in primary_routes:
        page = pages.get(root / route)
        if not page:
            errors.append(f"{route}: missing required page")
            continue
        if page.h1_count != 1:
            errors.append(f"{route}: expected exactly 1 <h1>, found {page.h1_count}")
        for cls in ("mast", "brand", "sign", "navigation", "settings", "mail"):
            if page.classes.count(cls) != 1:
                errors.append(f"{route}: expected a single .{cls}")
        index_url = "#work" if route == "index.html" else "/#work"
        if page.navigation != [(index_url, "Index图录"), ("/blog/", "Blog博客")]:
            errors.append(f"{route}: expected bilingual Index and Blog navigation")
        if not {"top", "lang", "tone", "motion"} <= page.ids:
            errors.append(f"{route}: missing shared controls")
        paths = {urlparse(ref).path for ref in page.refs}
        if not {"/assets/css/shared.css", "/assets/js/shared.js",
                "/assets/fonts/dm-sans-latin-wght-normal.woff2",
                "/assets/fonts/newsreader-latin-standard-normal.woff2"} <= paths:
            errors.append(f"{route}: missing shared styles, scripts or local fonts")
        if not any(ic.get("type") == "image/jpeg" for ic in page.icons):
            errors.append(f'{route}: favicon must specify type="image/jpeg"')
        for key, val in page.meta_images:
            if not val.startswith(f"{HOST}/"):
                errors.append(f"{route}: {key} must be an absolute URL ({val})")

    # 3. One homepage index, a readable static fallback and intact catalogue data
    home = pages.get(root / "index.html")
    index_posts = None
    if home:
        required_ids = {
            "about-me", "research", "selected-projects", "work", "studies",
            "lang", "tone", "motion", "medium", "stage", "sky", "asciiHand", "agentMark",
            "anatomy", "replay", "ascii", "posterDialog", "posterClose", "zoomPoster", "viewPoster",
            "work-heading", "types", "topics", "range", "turn", "works", "pages", "folio-data",
        }
        required_ids.update(p["home"]["id"] for p in site_data["projects"] if p.get("featured"))
        missing_ids = required_ids - home.ids
        if missing_ids:
            errors.append(f"index.html: missing sections {sorted(missing_ids)}")
        featured = [p for p in site_data["projects"] if p.get("featured")]
        if "biography" not in home.classes:
            errors.append("index.html: missing .biography")
        if home.featured != [p["slug"] for p in featured]:
            errors.append("index.html: expected fallback links in featured project order")
        if home.classes.count("folio") != 1 or "demo" in home.ids or "plates" in home.classes:
            errors.append("index.html: expected one live index without preview controls or archive plates")
        home_assets = {urlparse(ref).path for ref in home.refs}
        if home_assets & ARCHIVE_STUDIES or "/assets/js/covers.js" in home_assets or not {
            "/assets/js/home/main.js", "/assets/js/home/gallery.js", "/assets/js/home/flight.js",
            "/assets/js/home/anatomy.js", "/assets/js/home/luma.js",
        } <= home_assets:
            errors.append("index.html: missing hero or poster scripts, or loaded archive-only scripts")
        try:
            catalogue = json.loads(home.folio_data)
            if not isinstance(catalogue, dict):
                raise ValueError("expected an object")
            index_posts = catalogue.pop("posts", None)
            if catalogue != {"news": references, "projects": site_data["projects"]}:
                errors.append("index.html: index references differ from data/site.json")
        except ValueError as exc:
            errors.append(f"index.html: invalid folio-data ({exc})")
        if {"news", "writing", "news-heading", "writing-heading"} & home.ids or (
            {"news-item", "dispatches", "writing", "post-card"} & set(home.classes)
            or home.covers or "/blog/why-the-blog/" in home.refs
        ):
            errors.append("index.html: retired News or Writing content duplicated outside the index")
        if "/projects/" not in home.refs:
            errors.append("index.html: missing project archive link")
        robot = ("https://kairunwen.github.io/Awesome-Robot-Use-Agent/", "Awesome Robot Use Agent")
        if home.headings[:1] != [robot]:
            errors.append("index.html: the first heading must link to the Awesome Robot Use Agent website")
        titles = {
            ref["url"]: ref["title"]
            for item in references for ref in item["references"]
            if ref.get("url") and ref.get("title")
        }
        if len(home.headings) != len(featured) or len({url for url, _ in home.headings}) != len(featured):
            errors.append("index.html: expected one distinct heading per featured work")
        for project, heading in zip(featured, home.headings):
            if project["home"]["id"] == "robot":
                continue
            url = next((link["url"] for link in project["links"] if link["label_en"] == "DIAL"),
                       project["primary_url"])
            if heading != (url, titles.get(url, project["title"])):
                errors.append(f"index.html: expected full title and correct link for {url}")

    # 4. Projects invariants (dynamic count, SWE-Shift video + external links)
    projects = pages.get(root / "projects/index.html")
    if projects:
        required_studies = {"arm", "key", "landscape", "rewardPlane", "road", "agentMark"}
        if not required_studies <= projects.ids or not ARCHIVE_STUDIES <= {urlparse(ref).path for ref in projects.refs}:
            errors.append("projects/index.html: missing illustration targets or scripts")
        actual_projects = projects.classes.count("project-card")
        if actual_projects != expected_projects:
            errors.append(f"projects/index.html: expected {expected_projects} .project-card entries from data/site.json, found {actual_projects}")
        if projects.classes.count("plates") != sum(bool(p.get("home")) for p in site_data["projects"]):
            errors.append("projects/index.html: missing interactive studies")
        for project in site_data["projects"]:
            if project["slug"] not in projects.ids or any(link["url"] not in projects.refs for link in project["links"]):
                errors.append(f"projects/index.html: lost an anchor or resource for {project['slug']}")
        has_swe_shift = any(p.get("slug") == "swe-shift" and p.get("video_url") for p in site_data.get("projects", []))
        if has_swe_shift:
            if len(projects.videos) < 1:
                errors.append("projects/index.html: expected SWE-Shift video player")
            else:
                v = projects.videos[0]
                needed_attrs = {"controls", "autoplay", "muted", "loop", "playsinline", "poster", "aria-label"}
                if not needed_attrs <= set(v.keys()) or v.get("preload") != "auto":
                    errors.append("projects/index.html: SWE-Shift <video> missing required autoplay/loop/controls attributes")
            for url in (
                "https://arxiv.org/abs/2610.32196",
                "https://arxiv.org/pdf/2610.32196",
                "https://github.com/JeixHuang/SWE-Shift",
            ):
                if url not in projects.refs:
                    errors.append(f"projects/index.html: missing SWE-Shift external link {url}")

    # 5. Unified Blog gallery + Why the blog + legacy alias
    blog_idx = pages.get(root / "blog/index.html")
    if blog_idx:
        if blog_idx.classes.count("post-card") < 1 or blog_idx.classes.count("post-excerpt") < 1:
            errors.append("blog/index.html: missing .post-card or .post-excerpt")
        if "writing-grid" not in blog_idx.classes or len(blog_idx.covers) != blog_idx.classes.count("post-card"):
            errors.append("blog/index.html: expected one shared illustration per post")
        if "/blog/why-the-blog/" not in blog_idx.refs:
            errors.append("blog/index.html: missing link to /blog/why-the-blog/")

    if not (root / "blog/2026/01/29/why-the-blog/index.html").exists():
        errors.append("blog/2026/01/29/why-the-blog/index.html: missing legacy redirect page")

    why_post = pages.get(root / "blog/why-the-blog/index.html")
    if why_post:
        for cls in ("article-main", "article-body", "reading-tools"):
            if cls not in why_post.classes:
                errors.append(f"blog/why-the-blog/index.html: missing .{cls}")
        if "citation" not in why_post.ids:
            errors.append("blog/why-the-blog/index.html: missing #citation BibTeX section")
        poster = "/blog/why-the-blog/book.png"
        if poster not in why_post.refs or ("og:image", HOST + poster) not in why_post.meta_images:
            errors.append("blog/why-the-blog/: link preview and canvas fallback must use the book")
        tags = why_post.covers.get("why-the-blog", [])
        if not tags or 'data-art="book"' not in tags[0] or not any(tag.startswith("<canvas ") for tag in tags):
            errors.append("blog/why-the-blog/: expected the live book illustration")
        for page in (home, blog_idx, why_post):
            if page and any(urlparse(url).path.endswith("why-the-blog.png") for url in page.refs):
                errors.append("Why the blog still displays the old image")

    # 6. Auxiliary files (RSS, JSON, sitemap, robots, .nojekyll)
    for aux in ("blog/rss.xml", "blog/posts.json", "sitemap.xml", "robots.txt", ".nojekyll"):
        if not (root / aux).exists():
            errors.append(f"{aux}: missing auxiliary file")

    if (root / "blog/rss.xml").exists():
        try:
            ET.fromstring((root / "blog/rss.xml").read_text(encoding="utf-8"))
        except ET.ParseError as exc:
            errors.append(f"blog/rss.xml: invalid XML ({exc})")

    if (root / "sitemap.xml").exists():
        sm_text = (root / "sitemap.xml").read_text(encoding="utf-8")
        try:
            ET.fromstring(sm_text)
        except ET.ParseError as exc:
            errors.append(f"sitemap.xml: invalid XML ({exc})")
        if "/publications/" in sm_text:
            errors.append("sitemap.xml: must not contain /publications/")

    if (root / "blog/posts.json").exists():
        try:
            posts_data = json.loads((root / "blog/posts.json").read_text(encoding="utf-8"))
            if not isinstance(posts_data, list) or len(posts_data) < 1:
                errors.append("blog/posts.json: expected non-empty JSON array")
            else:
                slugs = [post["slug"] for post in posts_data]
                if len(set(slugs)) != len(slugs) or (blog_idx and slugs != list(blog_idx.covers)):
                    errors.append("blog/posts.json: expected one entry per blog card in archive order")
                if index_posts != expected_index_posts(posts_data):
                    errors.append("index.html: expected published blog metadata, newest first")
                for post in posts_data:
                    slug = post["slug"]
                    article_path = root / post["permalink"].lstrip("/") / "index.html"
                    article = pages.get(article_path)
                    for page in (blog_idx, article):
                        if not page or not article or not article.covers.get(slug) or page.covers.get(slug) != article.covers[slug]:
                            errors.append(f"{slug}: cover does not match across reading surfaces")
                            break
                        if page is not article and post["permalink"] not in page.refs:
                            errors.append(f"{slug}: missing link to published post")
                        if not any(urlparse(ref).path == "/assets/js/covers.js" for ref in page.refs):
                            errors.append(f"{slug}: missing shared cover script")
        except (ValueError, KeyError, TypeError) as exc:
            errors.append(f"blog/posts.json: invalid post metadata ({exc})")

    # 7. Strict dynamic draft & showcase boundary scan
    forbidden_drafts = discover_forbidden_draft_slugs()
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.suffix not in (".html", ".json", ".xml", ".js"):
            continue
        text = path.read_text(encoding="utf-8")
        rel = str(path.relative_to(root))
        for forbidden in sorted(forbidden_drafts):
            if forbidden in text:
                errors.append(f"{rel}: unpublished draft slug leaked ({forbidden})")
        if not allow_showcase and "html-post-showcase" in text:
            errors.append(f"{rel}: preview showcase leaked into production output")
        if rel == "assets/js/home/folio.js" and ("previewOrder" in text or "文章增多后" in text):
            errors.append(f"{rel}: local preview leaked into production output")

    # 8. Optional showcase page verification (when checking _site_preview)
    if allow_showcase:
        sc = pages.get(root / "preview/html-post-showcase/index.html")
        if not sc:
            errors.append("preview/html-post-showcase/index.html: missing showcase page")
        else:
            if sc.h1_count != 1:
                errors.append(f"preview/html-post-showcase/index.html: expected 1 <h1>, found {sc.h1_count}")
            for cls in (
                "mast", "article-main", "toc-nav", "toc-indicator",
                "x-card", "media-stage", "viz", "seg-toggle", "preset-grid", "fn-ref",
            ):
                if cls not in sc.classes:
                    errors.append(f"preview/html-post-showcase/index.html: missing .{cls}")
            if sc.classes.count("art-svg") < 6:
                errors.append(f"preview/html-post-showcase/index.html: expected >= 6 .art-svg presets, found {sc.classes.count('art-svg')}")

    stats = {
        "pages": len(pages),
        "projects": expected_projects,
        "draft_guards": len(forbidden_drafts),
    }
    return errors, stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate built JeixHuang.github.io output.")
    parser.add_argument("target", nargs="?", default="_site", help="Directory to validate (default: _site)")
    parser.add_argument("--allow-showcase", action="store_true", help="Allow and validate preview/html-post-showcase")
    args = parser.parse_args()

    target_root = Path(args.target).resolve()
    errors, stats = check_site(target_root, allow_showcase=args.allow_showcase)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    mode = "preview (+showcase)" if args.allow_showcase else "production"
    print(
        f"OK ({mode}): {stats['pages']} HTML pages verified; 0 duplicate IDs, internal links & anchors valid, "
        f"single Index, Projects ({stats['projects']}) + SWE-Shift video, "
        f"unified Blog, feeds, and {stats['draft_guards']} draft guards clean."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
