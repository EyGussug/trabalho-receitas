# Login com CSRF (robusto: usa arquivo temporÃ¡rio p/ JSON)
$csrf = (curl.exe -s -c cookies.txt "http://localhost:3000/api/csrf-token" | ConvertFrom-Json).csrfToken
$tmp = Join-Path $env:TEMP 'body-login.json'
@"
{ "email": "admin@gussug.local", "password": "123456" }
"@ | Set-Content -Path $tmp -Encoding ascii -NoNewline

# -i para ver headers (inclui Set-Cookie: sid=...)
curl.exe -i -b cookies.txt -c cookies.txt -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" -H "X-CSRF-Token: $csrf" --data-binary "@$tmp"

# rota protegida (deve 200)
curl.exe -s -b cookies.txt "http://localhost:3000/api/users?page=1&pageSize=10" | ConvertFrom-Json
