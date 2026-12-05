#!/usr/bin/env python3
"""将课件打包成单个离线 HTML。

用法：
    python3 bundle.py 课件-<课题>/<课题>.html [-o 输出路径]

处理：
    <link rel="stylesheet" href="本地">  → 内联 <style>（CSS 中的 url() 也会内嵌）
    <script src="本地">                 → 内联 <script>
    src="本地" / poster="本地" / style 与 <style> 中的 url(本地) → data URI
输出默认为同目录下的 <课题>-离线版.html。
"""
import argparse
import base64
import mimetypes
import re
import sys
from pathlib import Path

warnings = []
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("font/woff2", ".woff2")


def is_local(ref: str) -> bool:
    ref = ref.strip()
    if re.match(r"^(https?:)?//", ref):
        warnings.append(f"外部资源（离线时不可用）：{ref}")
        return False
    return not ref.startswith(("data:", "#", "javascript:", "mailto:"))


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def resolve(base: Path, ref: str):
    p = (base / ref.split("?")[0].split("#")[0]).resolve()
    if not p.exists():
        warnings.append(f"找不到文件：{ref}")
        return None
    return p


def inline_css_urls(css: str, base: Path) -> str:
    def rep(m):
        ref = m.group(1) or m.group(2) or m.group(3)
        if not is_local(ref):
            return m.group(0)
        p = resolve(base, ref)
        return f'url("{data_uri(p)}")' if p else m.group(0)
    # 引号内整体匹配，避免误处理 data URI 内部的 url(#id)
    return re.sub(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")\s]+))\s*\)""", rep, css)


def bundle(src: Path) -> str:
    base = src.parent
    html = src.read_text(encoding="utf-8")
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)  # 去掉注释（含注释掉的示例引用）

    def rep_attr(m):
        ref = m.group(3)
        if not is_local(ref):
            return m.group(0)
        p = resolve(base, ref)
        return f'{m.group(1)}={m.group(2)}{data_uri(p)}{m.group(2)}' if p else m.group(0)
    # 先替换 HTML 本身的资源属性，再内联 CSS/JS（避免误匹配 JS 注释中的示例路径）
    html = re.sub(r"""\b(src|poster|href)=(["'])([^"']+\.(?:png|jpe?g|gif|svg|webp|mp4|webm|mp3|wav|ogg|m4a))\2""",
                  rep_attr, html, flags=re.I)

    def rep_link(m):
        tag = m.group(0)
        if not re.search(r"""rel=["']?stylesheet""", tag):
            return tag
        href = re.search(r"""href=["']([^"']+)["']""", tag)
        if not href or not is_local(href.group(1)):
            return tag
        p = resolve(base, href.group(1))
        if not p:
            return tag
        css = inline_css_urls(p.read_text(encoding="utf-8"), p.parent)
        return f"<style>/* {href.group(1)} */\n{css}\n</style>"
    html = re.sub(r"<link\b[^>]*>", rep_link, html)

    def rep_script(m):
        p = resolve(base, m.group(2)) if is_local(m.group(2)) else None
        if not p:
            return m.group(0)
        js = p.read_text(encoding="utf-8").replace("</script", "<\\/script")
        return f"<script>/* {m.group(2)} */\n{js}\n</script>"
    html = re.sub(r"""<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*</script>""", rep_script, html)

    # 内联 style 属性与 <style> 块中的 url()
    html = re.sub(r"""style=(["'])(.*?)\1""",
                  lambda m: f"style={m.group(1)}{inline_css_urls(m.group(2), base)}{m.group(1)}", html, flags=re.S)
    html = re.sub(r"(<style\b[^>]*>)(.*?)(</style>)",
                  lambda m: m.group(1) + inline_css_urls(m.group(2), base) + m.group(3), html, flags=re.S)
    return html


def main():
    ap = argparse.ArgumentParser(description="打包为单个离线 HTML")
    ap.add_argument("src")
    ap.add_argument("-o", "--out")
    a = ap.parse_args()
    src = Path(a.src).resolve()
    if not src.exists():
        sys.exit(f"找不到文件：{src}")
    out = Path(a.out) if a.out else src.with_name(f"{src.stem}-离线版.html")
    out.write_text(bundle(src), encoding="utf-8")
    size = out.stat().st_size / 1024 / 1024
    print(f"已生成：{out}（{size:.1f} MB）")
    if size > 50:
        print("⚠️ 文件超过 50MB，建议压缩图片或视频")
    for w in dict.fromkeys(warnings):
        print("⚠️", w)


if __name__ == "__main__":
    main()
