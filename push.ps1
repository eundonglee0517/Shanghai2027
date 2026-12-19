param(
    [string]$Message = "여행 플래너 업데이트"
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "[1/3] 빌드 중..." -ForegroundColor Cyan
& "$PSScriptRoot\build.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "빌드 실패. 중단합니다." -ForegroundColor Red
    Read-Host "엔터를 누르면 종료합니다"
    exit 1
}

Write-Host "[2/3] 변경사항 커밋 중..." -ForegroundColor Cyan
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    git commit -m $Message
    if ($LASTEXITCODE -ne 0) {
        Write-Host "커밋 실패. 중단합니다." -ForegroundColor Red
        Read-Host "엔터를 누르면 종료합니다"
        exit 1
    }
} else {
    Write-Host "새로 커밋할 변경사항이 없습니다."
}

Write-Host "[3/3] 푸시 중..." -ForegroundColor Cyan
git push
if ($LASTEXITCODE -ne 0) {
    Write-Host "푸시 실패." -ForegroundColor Red
    Read-Host "엔터를 누르면 종료합니다"
    exit 1
}

Write-Host "완료!" -ForegroundColor Green
Read-Host "엔터를 누르면 종료합니다"
