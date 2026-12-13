# Shanghai2027 여행 일정 페이지 (비밀번호 보호)

여행 멤버만 비밀번호를 입력해 열람할 수 있도록 **AES-256-GCM (PBKDF2-HMAC-SHA256, 600,000회)** 으로 암호화된 정적 페이지입니다.

- 원본 평문 파일(`src/index.html`)은 `.gitignore`로 제외되어 Git에 올라가지 않습니다.
- 배포되는 `index.html`에는 암호문과 비밀번호 입력 화면만 포함되며, 브라우저(HTTPS)에서만 복호화됩니다.

## 일정 수정 및 배포 방법

1. 로컬의 `src\index.html`을 수정합니다.
2. 암호화 빌드 실행 (비밀번호는 화면에 표시되지 않음):
   ```powershell
   .\build.cmd
   ```
   *(또는 PowerShell 정책 우회 실행: `powershell -ExecutionPolicy Bypass -File .\build.ps1`)*
3. 변경된 암호화 `index.html`을 커밋·푸시합니다:
   ```powershell
   git add index.html
   git commit -m "여행 일정 업데이트"
   git push
   ```

## GitHub Pages 최초 1회 설정

1. GitHub 저장소 **Settings → Pages** 이동
2. **Build and deployment → Source**: `Deploy from a branch`
3. **Branch**: `main` / `/ (root)` 선택 후 **Save**
4. 1~2분 뒤 `https://<GitHub아이디>.github.io/Shanghai2027/` 주소로 접속해 비밀번호 입력 확인
