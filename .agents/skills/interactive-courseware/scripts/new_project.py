#!/usr/bin/env python3
"""创建新课件项目。

用法：
    python3 new_project.py <课题> [--theme nature] [--dest 目录]

生成：
    课件-<课题>/
    ├── <课题>.html        由 engine/base.html 生成
    ├── lib/engine.css  lib/engine.js  lib/theme.css
    ├── lib/components/    全部组件（交付时只会内嵌实际引用的）
    └── assets/
"""
import argparse
import shutil
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser(description="创建新课件项目")
    ap.add_argument("title", help="课题，如：植物细胞")
    ap.add_argument("--theme", default="nature", help="主题名（themes/ 下的文件名，不含 .css）")
    ap.add_argument("--dest", default=".", help="项目创建位置，默认当前目录")
    a = ap.parse_args()

    theme = SKILL / "themes" / f"{a.theme}.css"
    if not theme.exists():
        avail = ", ".join(p.stem for p in (SKILL / "themes").glob("*.css"))
        sys.exit(f"找不到主题 {a.theme}，可用主题：{avail}")

    proj = Path(a.dest).resolve() / f"课件-{a.title}"
    page = proj / f"{a.title}.html"
    lib = proj / "lib"
    if page.exists() or lib.exists():
        sys.exit(f"{page.name} 或 lib/ 已存在于 {proj}（为避免覆盖，已停止）")

    # 允许项目目录已存在（步骤 1–5 的 md 文档、assets 素材可能已在其中）
    lib.mkdir(parents=True)
    (proj / "assets").mkdir(exist_ok=True)
    shutil.copy(SKILL / "engine" / "engine.css", lib / "engine.css")
    shutil.copy(SKILL / "engine" / "engine.js", lib / "engine.js")
    shutil.copy(theme, lib / "theme.css")
    comp = SKILL / "components"
    if comp.exists():
        shutil.copytree(comp, lib / "components", ignore=shutil.ignore_patterns("*.md", "demo*"))

    html = (SKILL / "engine" / "base.html").read_text(encoding="utf-8")
    page.write_text(html.replace("{{TITLE}}", a.title), encoding="utf-8")
    print(f"已创建：{proj}")


if __name__ == "__main__":
    main()
