# ETag/304 (logando antes)
$csrf = (curl.exe -s -c cookies.txt "http://localhost:3000/api/csrf-token" | ConvertFrom-Json).csrfToken
$tmp = Join-Path $env:TEMP 'body-login-etag.json'
@"
{ "email": "admin@gussug.local", "password": "123456" }
"@ | Set-Content -Path $tmp -Encoding ascii -NoNewline
curl.exe -s -b cookies.txt -c cookies.txt -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" -H "X-CSRF-Token: $csrf" --data-binary "@$tmp" > $null

# pega o ETag real (200)
$head = curl.exe -s -b cookies.txt -I "http://localhost:3000/api/users?page=1&pageSize=10"
$etag = ($head | Select-String -Pattern '^ETag:').Line.Split(':',2)[1].Trim()
Write-Host "ETag encontrado: $etag"

# conditional GET
curl.exe -s -b cookies.txt -H "If-None-Match: $etag" -I "http://localhost:3000/api/users?page=1&pageSize=10"
