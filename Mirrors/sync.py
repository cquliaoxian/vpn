"""Refresh the VPN clients' upstream assets without running upstream code."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://raw.githubusercontent.com/cquliaoxian/vpn/main/"
URL = re.compile(r"https://[^\s,\x22\x27<>]+")
MAX_BYTES = 25 * 1024 * 1024


def fetch(source):
    user_agent = "vpn-resource-mirror/1.0"
    if urlsplit(source).hostname == "ddgksf2013.top":
        # The author's site serves raw scripts to Quantumult X clients.
        user_agent = "Quantumult X/1.5.5 (iPhone; iOS 26.0; Scale/3.00)"
    request = Request(source, headers={"User-Agent": user_agent, "Accept": "*/*"})
    with urlopen(request, timeout=35) as response:
        data = response.read(MAX_BYTES + 1)
        mime = response.headers.get_content_type()
    if not data or len(data) > MAX_BYTES or mime == "text/html":
        raise ValueError("empty, oversized, or HTML response")
    if urlsplit(source).path.lower().endswith(".png") and not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("invalid PNG")
    return data


def script_dependency(url):
    parts = urlsplit(url)
    if not parts.path.lower().endswith((".js", ".json", ".png")):
        return None
    if parts.netloc == "github.com" and "/raw/" in parts.path:
        return "https://raw.githubusercontent.com" + parts.path.replace("/raw/", "/", 1) + ("?" + parts.query if parts.query else "")
    if parts.netloc in {"raw.githubusercontent.com", "gist.githubusercontent.com", "ddgksf2013.top", "cdn.jsdelivr.net", "raw.gitmirror.com"}:
        return url
    return None


def rewrite_dependencies(data, source, target, known):
    if not target.startswith(("Mirrors/Rewrites/", "Mirrors/Scripts/")):
        return data, {}
    contents = data.decode("utf-8-sig")
    dependencies = {}
    result = []
    for line in contents.splitlines(keepends=True):
        active = line.lstrip()
        is_task = target.endswith(".json") and re.search(r"\bevent-(?:interaction|network)\b", line)
        if is_task or not active.startswith(("#", ";", "//", "*")) and re.search(
            r"\b(?:script-(?:path|request|response)[-\w]*|script-(?:analyze|echo|filter|generic)|\$\.getScript|importScripts|require)\b", line
        ):
            def replace(match):
                dependency = script_dependency(match[0].rstrip(")"))
                if not dependency or dependency == source or dependency.startswith(BASE):
                    return match[0]
                parts = urlsplit(dependency)
                category = "Icons" if parts.path.lower().endswith(".png") else "Scripts"
                destination = known.get(dependency, f"Mirrors/{category}/{parts.netloc}{parts.path}")
                dependencies[dependency] = destination
                return BASE + destination + match[0][len(match[0].rstrip(")")):]
            line = URL.sub(replace, line)
        result.append(line)
    return "".join(result).encode("utf-8"), dependencies


def main():
    sources = json.loads((ROOT / "Mirrors/sources.json").read_text(encoding="utf-8"))
    optional = set(json.loads((ROOT / "Mirrors/optional-sources.json").read_text(encoding="utf-8")))
    known = dict(sources)
    pending = dict(sources)
    downloaded = {}
    failures = {}
    with ThreadPoolExecutor(max_workers=16) as pool:
        while pending:
            batch, pending = pending, {}
            tasks = {source: pool.submit(fetch, source) for source in batch}
            for source, target in batch.items():
                try:
                    data, dependencies = rewrite_dependencies(tasks[source].result(), source, target, known)
                    downloaded[source] = (target, data, dependencies)
                    for url, destination in dependencies.items():
                        if url not in known:
                            known[url] = destination
                            pending[url] = destination
                except (OSError, ValueError) as error:
                    failures[source] = str(error)
    unavailable = {source for source in failures if not (ROOT / known[source]).is_file()}
    while True:
        blocked = {source for source, (_, _, deps) in downloaded.items() if unavailable.intersection(deps)}
        new = {source for source in blocked if not (ROOT / known[source]).is_file()}
        if new <= unavailable:
            break
        unavailable.update(new)
    for source, (target, data, _) in downloaded.items():
        if source in blocked:
            failures[source] = "a referenced script has no local copy"
            continue
        destination = ROOT / target
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
    for source, error in sorted(failures.items()):
        level = "warning: " if source in optional and source not in unavailable else ""
        print(f"{level}{source}: {error}", file=sys.stderr)
    print(f"Fetched {len(downloaded) - len(blocked)} of {len(known)} resources")
    return bool(failures.keys() - optional or failures.keys() & unavailable)


if __name__ == "__main__":
    sys.exit(main())
