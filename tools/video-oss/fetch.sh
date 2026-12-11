#!/usr/bin/env bash
# 영상 오픈소스 스킬 받기 (lock.json 의 고정 커밋만). 저장소에는 안 올리고 .claude/skills/ 에 깐다(.gitignore).
# 사용: bash tools/video-oss/fetch.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LOCK="$ROOT/tools/video-oss/lock.json"
CACHE="${VIDEO_OSS_CACHE:-$ROOT/tools/video-oss/vendor}"
mkdir -p "$CACHE" "$ROOT/.claude/skills"

python3 - "$LOCK" <<'PY' > "$CACHE/.plan"
import json, sys
for r in json.load(open(sys.argv[1]))["repos"]:
    paths = sorted({p for ps in r["skills"].values() for p in ps})
    print("REPO", r["name"], r["url"], r["commit"], " ".join(paths))
    for skill, ps in r["skills"].items():
        print("SKILL", r["name"], skill, " ".join(ps))
PY

while read -r kind a b c d; do
  if [ "$kind" = REPO ]; then
    name=$a url=$b commit=$c dir="$CACHE/$a"
    if [ ! -d "$dir/.git" ]; then
      git clone -q --filter=blob:none --no-checkout "$url" "$dir"
    fi
    git -C "$dir" sparse-checkout init --no-cone >/dev/null
    printf '%s\n' $d | sed 's#^#/#' | git -C "$dir" sparse-checkout set --no-cone --stdin
    git -C "$dir" fetch -q --depth 1 origin "$commit" 2>/dev/null || git -C "$dir" fetch -q origin
    git -C "$dir" checkout -q "$commit"
    echo "받음 $name @ ${commit:0:7}"
  else
    repo=$a skill=$b dst="$ROOT/.claude/skills/$skill"
    rm -rf "$dst"; mkdir -p "$dst"
    for p in $c ${d:-}; do
      src="$CACHE/$repo/$p"
      if [ -d "$src" ]; then
        # 폴더 경로가 스킬 폴더 자체(.claude/skills/x, packages/skills/skills/x)면 안의 내용을 그대로 펼친다
        case "$p" in */skills/*) cp -r "$src/." "$dst/";; *) cp -r "$src" "$dst/";; esac
      elif [ -f "$src" ]; then
        cp "$src" "$dst/"
      fi
    done
    # 스킬 파일 이름이 SKILL.md 가 아니면(문서만 받은 경우) 안내 SKILL.md 를 만든다
    if [ ! -f "$dst/SKILL.md" ]; then
      doc=$(ls "$dst"/*.md | grep -v LICENSE | head -1)
      printf -- '---\nname: %s\ndescription: %s 원문(참고 문서). 쇼츠 편집 규칙을 볼 때 읽는다.\n---\n\n%s 를 읽는다.\n' "$skill" "$repo" "$(basename "$doc")" > "$dst/SKILL.md"
    fi
    echo "  스킬 $skill"
  fi
done < "$CACHE/.plan"
echo "끝. 우리 규칙이 먼저: docs/VIDEO_OSS.md"
