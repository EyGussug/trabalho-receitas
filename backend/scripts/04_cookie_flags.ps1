$csrf = (curl.exe -s -c cookies.txt "http://localhost:3000/api/csrf-token" | ConvertFrom-Json).csrfToken
$body = @{ email="admin@gussug.local"; password="123456" } | ConvertTo-Json -Compress
curl.exe -i -b cookies.txt -c cookies.txt -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" -H "X-CSRF-Token: $csrf" --data-raw "$body" | `
  Select-String -Pattern "Set-Cookie: sid=" -Context 0,0
