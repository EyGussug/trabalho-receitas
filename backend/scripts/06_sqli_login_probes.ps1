# Probes SQLi no login (esperado: 400/401, nunca 200)
$csrf = (curl.exe -s -c cookies.txt "http://localhost:3000/api/csrf-token" | ConvertFrom-Json).csrfToken
$tmp = Join-Path $env:TEMP 'body-login-sqli.json'

# Use here-strings p/ nÃ£o quebrar com aspas
$payloads = @(
@'" OR "1"="1'@,
@'admin@gussug.local' OR '1'='1'@,
@'admin@gussug.local" OR 1=1 -- -'@
)

foreach ($email in $payloads) {
@"
{ "email": "$email", "password": "x" }
"@ | Set-Content -Path $tmp -Encoding ascii -NoNewline

  Write-Host "Testando: $email"
  curl.exe -s -o - -w "`nHTTP:%{http_code}`n" -b cookies.txt -c cookies.txt -X POST "http://localhost:3000/api/auth/login" `
    -H "Content-Type: application/json" -H "X-CSRF-Token: $csrf" --data-binary "@$tmp"
}
