# Auto Review Hook — 설계 문서

**날짜:** 2026-06-22  
**목표:** Claude가 파일을 수정할 때마다 자동으로 코드 리뷰 + 수정을 실행하는 구조

---

## 구조 개요

```
Claude Edit/Write 실행
        ↓
PostToolUse 훅 발동
        ↓
CLAUDE_REVIEW_IN_PROGRESS=1? → YES: 종료 (루프 방지)
        ↓ NO
환경변수 = "1" 세팅
        ↓
수정된 파일 경로 추출 (stdin JSON)
        ↓
.ts/.tsx/.java 파일만 → claude /code-review --fix
        ↓
환경변수 = "0" 해제
```

---

## 파일 구성

```
justmarket-front/
└── .claude/
    ├── settings.json       ← 훅 등록
    └── hooks/
        └── auto-review.ps1 ← 훅 스크립트
```

---

## settings.json

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "powershell -File .claude/hooks/auto-review.ps1"
          }
        ]
      }
    ]
  }
}
```

---

## auto-review.ps1

```powershell
if ($env:CLAUDE_REVIEW_IN_PROGRESS -eq "1") { exit 0 }
$env:CLAUDE_REVIEW_IN_PROGRESS = "1"

$file = ([Console]::In.ReadToEnd() | ConvertFrom-Json).tool_input.file_path
if ($file -match '\.(ts|tsx|java)$') {
    claude -p "/code-review --fix $file" --max-turns 5
}

$env:CLAUDE_REVIEW_IN_PROGRESS = "0"
```

---

## 설계 결정 사항

| 항목 | 결정 | 이유 |
|------|------|------|
| 훅 위치 | 프로젝트 레벨 `.claude/` | 다른 프로젝트에 영향 없음 |
| 리뷰 대상 | `.ts`, `.tsx`, `.java` | SVG/JSON/설정 파일 제외 |
| 연관 파일 탐색 | `/code-review` 스킬에 위임 | 별도 import 파싱 불필요 |
| 루프 방지 | 환경변수 가드 | 리뷰 수정 → 재발동 차단 |
| max-turns | 5 | 리뷰+수정 사이클 비용 제한 |
