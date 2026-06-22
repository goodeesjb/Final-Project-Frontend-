# Auto Review Hook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Claude가 파일을 Edit/Write할 때마다 자동으로 `/code-review --fix`를 실행하는 PostToolUse 훅 구성

**Architecture:** Claude Code의 `PostToolUse` 훅을 프로젝트 레벨 `settings.json`에 등록하고, PowerShell 스크립트가 stdin으로 수신한 도구 입력 JSON에서 파일 경로를 추출해 리뷰를 실행한다. 환경변수 가드로 리뷰가 파일을 수정할 때 재발동되는 무한 루프를 방지한다.

**Tech Stack:** Claude Code hooks, PowerShell 5.1, Windows 11

## Global Constraints

- 프로젝트 경로: `C:\Users\editi\git\Final-Project-Frontend-\justmarket-front`
- 훅은 프로젝트 레벨에만 적용 (글로벌 `~/.claude/settings.json` 수정 금지)
- PowerShell 5.1 문법 사용 (`&&` 연산자 사용 불가)
- 리뷰 대상: `.ts`, `.tsx`, `.java` 파일만

---

## File Map

| 경로 | 상태 | 역할 |
|------|------|------|
| `.claude/settings.json` | 신규 생성 | PostToolUse 훅 등록 |
| `.claude/hooks/auto-review.ps1` | 신규 생성 | 파일 경로 추출 + 리뷰 실행 |

---

### Task 1: `.claude/settings.json` 생성

**Files:**
- Create: `.claude/settings.json`

**Interfaces:**
- Produces: `PostToolUse` 훅 — `Edit|Write` 매처, `powershell -File .claude/hooks/auto-review.ps1` 커맨드

- [ ] **Step 1: `.claude` 디렉토리 생성**

```powershell
New-Item -ItemType Directory -Force .claude
New-Item -ItemType Directory -Force .claude\hooks
```

- [ ] **Step 2: `settings.json` 작성**

파일 내용:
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

- [ ] **Step 3: JSON 유효성 확인**

```powershell
Get-Content .claude\settings.json | ConvertFrom-Json
```

Expected: 오류 없이 PSCustomObject 출력

- [ ] **Step 4: 커밋**

```powershell
git add .claude/settings.json
git commit -m "feat: register PostToolUse auto-review hook"
```

---

### Task 2: `auto-review.ps1` 훅 스크립트 작성

**Files:**
- Create: `.claude/hooks/auto-review.ps1`

**Interfaces:**
- Consumes: stdin JSON `{ "tool_input": { "file_path": "<path>" } }` (Claude Code가 PostToolUse 훅에 전달)
- Consumes: 환경변수 `CLAUDE_REVIEW_IN_PROGRESS` (루프 가드)
- Produces: 해당 파일에 대한 `/code-review --fix` 실행 결과

- [ ] **Step 1: 스크립트 동작 수동 테스트 (작성 전)**

```powershell
# 테스트용 JSON을 stdin으로 파이프해서 파싱되는지 확인
echo '{"tool_input":{"file_path":"src/components/admin/BannerManagement.tsx"}}' | powershell -Command "([Console]::In.ReadToEnd() | ConvertFrom-Json).tool_input.file_path"
```

Expected: `src/components/admin/BannerManagement.tsx`

- [ ] **Step 2: `auto-review.ps1` 작성**

```powershell
if ($env:CLAUDE_REVIEW_IN_PROGRESS -eq "1") { exit 0 }
$env:CLAUDE_REVIEW_IN_PROGRESS = "1"

$file = ([Console]::In.ReadToEnd() | ConvertFrom-Json).tool_input.file_path
if ($file -match '\.(ts|tsx|java)$') {
    claude -p "/code-review --fix $file" --max-turns 5
}

$env:CLAUDE_REVIEW_IN_PROGRESS = "0"
```

- [ ] **Step 3: 가드 로직 수동 테스트**

```powershell
# 가드 세팅 상태에서 스크립트 실행 시 즉시 종료되는지 확인
$env:CLAUDE_REVIEW_IN_PROGRESS = "1"
echo '{"tool_input":{"file_path":"src/App.tsx"}}' | powershell -File .claude/hooks/auto-review.ps1
echo "exit code: $LASTEXITCODE"
$env:CLAUDE_REVIEW_IN_PROGRESS = "0"
```

Expected: exit code 0, claude 명령어 실행 안 됨

- [ ] **Step 4: 파일 필터 수동 테스트**

```powershell
# .json 파일은 실행 안 되는지 확인 (claude 명령 호출 없이 exit 0)
echo '{"tool_input":{"file_path":"package.json"}}' | powershell -File .claude/hooks/auto-review.ps1
echo "exit code: $LASTEXITCODE"
```

Expected: exit code 0, claude 명령어 실행 안 됨

- [ ] **Step 5: 커밋**

```powershell
git add .claude/hooks/auto-review.ps1
git commit -m "feat: add auto-review PowerShell hook script"
```

---

### Task 3: 엔드투엔드 검증

**Files:**
- Modify: `src/components/admin/BannerManagement.tsx` (테스트용 임시 수정 후 복원)

- [ ] **Step 1: Claude Code 재시작으로 훅 로드 확인**

현재 Claude Code 세션을 종료 후 재시작. 프로젝트 디렉토리(`justmarket-front`)에서 실행.

- [ ] **Step 2: 테스트 파일 수정 요청**

Claude에게 다음 요청:
> "`src/components/admin/BannerManagement.tsx`에 주석 한 줄 추가해줘"

- [ ] **Step 3: 훅 발동 확인**

파일 수정 직후 콘솔에 code-review 실행 로그가 출력되는지 확인.
Expected: `claude -p "/code-review --fix src/components/admin/BannerManagement.tsx"` 실행됨

- [ ] **Step 4: 무한 루프 미발생 확인**

리뷰가 파일을 수정해도 훅이 재발동되지 않고 한 번만 실행되는지 확인.

- [ ] **Step 5: 테스트용 변경사항 복원 후 커밋**

```powershell
git restore src/components/admin/BannerManagement.tsx
git commit --allow-empty -m "test: verify auto-review hook end-to-end"
```
