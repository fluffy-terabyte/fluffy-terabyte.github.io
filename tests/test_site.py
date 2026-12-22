import html
import json
import re
import unittest
import xml.dom.minidom
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://fluffybyte.me"
PAGES = ["index.html", "404.html"]


class Page(HTMLParser):
    def __init__(self, name):
        super().__init__()
        self.tags = []
        self.source = (ROOT / name).read_text(encoding="utf-8")
        self.feed(self.source)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def all(self, name):
        return [attrs for tag, attrs in self.tags if tag == name]


class SiteTest(unittest.TestCase):
    def test_referenced_files_exist(self):
        sources = PAGES + [str(p.relative_to(ROOT)) for folder in ("css", "js") for p in (ROOT / folder).iterdir()]
        for name in sources:
            text = (ROOT / name).read_text(encoding="utf-8")
            for path in re.findall(r"/(?:img|css|js|fonts)/[\w.-]+", text):
                with self.subTest(source=name, path=path):
                    self.assertTrue((ROOT / path.lstrip("/")).is_file())

    def test_pages_have_one_heading_and_described_images(self):
        for name in PAGES:
            page = Page(name)
            with self.subTest(page=name):
                self.assertEqual(len(page.all("h1")), 1)
                self.assertTrue(all("alt" in image for image in page.all("img")))

    def test_structured_data_matches_canonical_url(self):
        page = Page("index.html")
        block = re.search(r'<script type="application/ld\+json">(.*?)</script>', page.source, re.S)
        canonical = next(link["href"] for link in page.all("link") if link.get("rel") == "canonical")
        self.assertEqual(json.loads(block.group(1))["url"], canonical)
        self.assertEqual(canonical, f"{SITE}/")

    def test_search_and_share_metadata_agree(self):
        page = Page("index.html")
        title = html.unescape(re.search(r"<title>(.*?)</title>", page.source).group(1))
        meta = {m.get("name") or m.get("property"): m.get("content") for m in page.all("meta")}
        self.assertLessEqual(len(title), 60)
        self.assertTrue(120 <= len(meta["description"]) <= 160)
        self.assertEqual(meta["og:title"], title)
        self.assertEqual(meta["og:description"], meta["description"])

    def test_email_is_not_in_the_html(self):
        self.assertNotIn("@proton.me", Page("index.html").source)

    def test_domain_and_sitemap(self):
        self.assertEqual((ROOT / "CNAME").read_text().strip(), "fluffybyte.me")
        sitemap = xml.dom.minidom.parse(str(ROOT / "sitemap.xml"))
        self.assertEqual(sitemap.getElementsByTagName("loc")[0].firstChild.data, f"{SITE}/")


if __name__ == "__main__":
    unittest.main()
