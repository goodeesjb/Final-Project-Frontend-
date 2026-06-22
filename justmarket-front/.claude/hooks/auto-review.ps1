if ($env:CLAUDE_REVIEW_IN_PROGRESS -eq "1") { exit 0 }
$env:CLAUDE_REVIEW_IN_PROGRESS = "1"

$file = ([Console]::In.ReadToEnd() | ConvertFrom-Json).tool_input.file_path
if ($file -match '\.(ts|tsx|java)$') {
    claude -p "/code-review --fix $file" --max-turns 5
}

$env:CLAUDE_REVIEW_IN_PROGRESS = "0"
