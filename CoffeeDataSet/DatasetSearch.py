import argparse
import json
import os
import re
import time
from io import BytesIO
from pathlib import Path
from typing import Any

import requests
from PIL import Image, ImageOps

BRAVE_IMAGE_URL = "https://api.search.brave.com/res/v1/images/search"

def parse_ts_catalog(ts_path: Path, category: str = "general") -> list[dict[str, Any]]:
    """Extract {id, name, detail} objects from TypeScript arrays."""
    if not ts_path.exists():
        raise FileNotFoundError(f"Catalog file not found: {ts_path}")

    content = ts_path.read_text(encoding="utf-8")
    print(f"Debug: Read {len(content)} characters from {ts_path.resolve()}")

    array_map = {
        "beans": "coffeeBeans",
        "grinders": "grinders",
        "machines": "machines",
    }
    target_var = array_map.get(category)

    search_text = content
    if target_var:
        m = re.search(rf"\bexport\s+const\s+{re.escape(target_var)}\b[\s\S]*?=\s*(\[[\s\S]*?\]);", content)
        if m:
            search_text = m.group(1)
        else:
            print(f"Debug: Could not find 'export const {target_var}', scanning full file instead.")

    items: list[dict[str, Any]] = []
    # Match flat { ... } object literals regardless of quote style
    for raw_obj in re.findall(r"\{[^{}]*\}", search_text):
        # Quote unquoted keys like { id: "foo", name: "bar" }
        normalized = re.sub(r'([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:', r'\1"\2":', raw_obj)
        # Convert single-quoted values to double-quoted values if needed
        normalized = re.sub(r":\s*'([^']*)'", r': "\1"', normalized)
        # Remove trailing commas before }
        normalized = re.sub(r",\s*\}", "}", normalized)

        try:
            obj = json.loads(normalized)
            if isinstance(obj, dict) and "id" in obj and "name" in obj:
                items.append(obj)
        except json.JSONDecodeError:
            continue

    return items

def search_image_brave(query: str, api_key: str, timeout: int = 15) -> list[str]:
    """Return candidate image URLs from Brave Image Search."""
    headers = {
        "Accept": "application/json",
        "X-Subscription-Token": api_key,
    }
    params = {
        "q": query,
        "count": 5,
        "safesearch": "strict",
    }
    resp = requests.get(BRAVE_IMAGE_URL, headers=headers, params=params, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()

    urls: list[str] = []
    for result in data.get("results", []):
        props = result.get("properties") or {}
        img_url = props.get("url") or result.get("thumbnail", {}).get("src")
        if img_url:
            urls.append(img_url)
    return urls


def download_and_convert_webp(
    url: str,
    out_path: Path,
    size: tuple[int, int] = (400, 400),
    timeout: int = 15,
) -> None:
    """Download an image, verify it, pad to square with white background, and save as WebP."""
    headers = {
        "User-Agent": "CatalogImageFetcher/1.0 (+https://example.com)"
    }
    resp = requests.get(url, headers=headers, timeout=timeout)
    resp.raise_for_status()

    content_type = resp.headers.get("Content-Type", "").lower()
    if "image" not in content_type:
        raise ValueError(f"Non-image Content-Type '{content_type}' from {url}")

    with Image.open(BytesIO(resp.content)) as img:
        img.load()
        if img.width < 100 or img.height < 100:
            raise ValueError(f"Image too small ({img.width}x{img.height}) from {url}")

        # Convert to RGBA first so transparent PNGs/WebPs composite cleanly onto white
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            rgba = img.convert("RGBA")
            background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
            composited = Image.alpha_composite(background, rgba).convert("RGB")
        else:
            composited = img.convert("RGB")

        # Fit inside target box while preserving aspect ratio, then pad to exact 400x400
        fitted = ImageOps.contain(composited, size, method=Image.Resampling.LANCZOS)
        canvas = Image.new("RGB", size, (255, 255, 255))
        offset_x = (size[0] - fitted.width) // 2
        offset_y = (size[1] - fitted.height) // 2
        canvas.paste(fitted, (offset_x, offset_y))

        out_path.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(out_path, format="WEBP", quality=85, method=6)


def build_query(item: dict[str, Any], category_hint: str) -> str:
    name = item["name"].strip()
    detail = (item.get("detail") or "").strip()
    if category_hint == "beans":
        return f"{name} coffee bag product"
    if category_hint == "grinders":
        return f"{name} coffee grinder product"
    if category_hint == "machines":
        return f"{name} {detail} product".strip()
    return f"{name} {detail} coffee product".strip()


def process_items(
    items: list[dict[str, Any]],
    out_dir: Path,
    log_path: Path,
    api_key: str,
    category_hint: str = "general",
    delay: float = 0.75,
    force: bool = False,
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    log_path.parent.mkdir(parents=True, exist_ok=True)

    with log_path.open("a", encoding="utf-8") as log_file:
        for idx, item in enumerate(items, start=1):
            item_id = item["id"].strip()
            dest = out_dir / f"{item_id}.webp"

            if dest.exists() and not force:
                print(f"[{idx}/{len(items)}] SKIP {item_id} (already exists)")
                continue

            query = build_query(item, category_hint)
            try:
                candidates = search_image_brave(query=query, api_key=api_key)
                if not candidates:
                    raise RuntimeError(f"No search results for query: '{query}'")

                last_err: Exception | None = None
                saved = False
                for candidate_url in candidates:
                    try:
                        download_and_convert_webp(candidate_url, dest, size=(400, 400))
                        saved = True
                        break
                    except Exception as err:
                        last_err = err
                        continue

                if not saved:
                    raise RuntimeError(f"All {len(candidates)} candidates failed; last error: {last_err}")

                print(f"[{idx}/{len(items)}] OK   {item_id} -> {dest.name}")
            except Exception as err:
                msg = f"FAIL | id={item_id} | name={item.get('name')} | query={query} | error={err}"
                print(f"[{idx}/{len(items)}] {msg}")
                log_file.write(msg + "\n")
                log_file.flush()

            if idx < len(items):
                time.sleep(delay)


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch and convert catalog item images to 400x400 WebP.")
    parser.add_argument("--input", required=True, type=Path, help="Path to TypeScript catalog file")
    parser.add_argument("--out-dir", default=Path("./output_webp"), type=Path, help="Output directory for .webp files")
    parser.add_argument("--log-file", default=Path("./failures.log"), type=Path, help="Failure log file path")
    parser.add_argument(
        "--category",
        choices=["general", "beans", "grinders", "machines"],
        default="general",
        help="Improves search query phrasing",
    )
    parser.add_argument("--delay", default=0.75, type=float, help="Delay in seconds between API calls")
    parser.add_argument("--force", action="store_true", help="Overwrite existing .webp files")
    args = parser.parse_args()

    api_key = os.environ.get("BRAVE_SEARCH_API_KEY", "").strip()
    if not api_key:
        raise EnvironmentError("Missing BRAVE_SEARCH_API_KEY environment variable.")

    items = parse_ts_catalog(args.input, category=args.category)
    print(f"Loaded {len(items)} catalog items from {args.input}")

    process_items(
        items=items,
        out_dir=args.out_dir,
        log_path=args.log_file,
        api_key=api_key,
        category_hint=args.category,
        delay=args.delay,
        force=args.force,
    )


if __name__ == "__main__":
    main()