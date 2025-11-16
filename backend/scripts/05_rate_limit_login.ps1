# 12 tentativas com senha errada â†’ apÃ³s ~10, deve 429
$csrf = (curl.exe -s -c cookies.txt "http://localhost:3000/api/csrf-token" | ConvertFrom-Json).csrfToken
$tmp = Join-Path $env:TEMP 'body-login-wrong.json'
$email = "admin@gussug.local"

for ($i=1; $i -le 12; $i++) {
  $pwd = "errada_$i"
@"
{ "email": "$email", "password": "$pwd" }
"@ | Set-Content -Path $tmp -Encoding ascii -NoNewline

  Write-Host "Tentativa $i"
  curl.exe -s -o - -w "  -> HTTP:%{http_code}`n" -b cookies.txt -c cookies.txt -X POST "http://localhost:3000/api/auth/login" `
    -H "Content-Type: application/json" -H "X-CSRF-Token: $csrf" --data-binary "@$tmp"
}
