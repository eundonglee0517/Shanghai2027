<#
.SYNOPSIS
  src\index.html 을 AES-256-GCM 으로 암호화해 배포용 index.html 을 생성합니다.
  비밀번호는 화면에 표시되지 않으며 파일이나 명령 이력에 남지 않습니다.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".\src\index.html")) {
    Write-Error "원본 파일(src\index.html)이 없습니다."
    exit 1
}

$sec1 = Read-Host "공유 페이지 비밀번호 입력" -AsSecureString
$sec2 = Read-Host "비밀번호 다시 입력 (확인)" -AsSecureString

$bstr1 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec1)
$bstr2 = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec2)
try {
    $pw1 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr1)
    $pw2 = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr2)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr1)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr2)
}

if ([string]::IsNullOrEmpty($pw1)) {
    Write-Error "비밀번호가 비어 있습니다."
    exit 1
}
if ($pw1 -cne $pw2) {
    Write-Error "두 비밀번호가 일치하지 않습니다."
    exit 1
}

$env:TRIP_PASSWORD = $pw1
try {
    node .\encrypt.mjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Remove-Item Env:TRIP_PASSWORD -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "다음 단계: git add index.html; git commit -m '일정 업데이트'; git push" -ForegroundColor Green
