$body = '{}'
curl.exe -s -o - -w "`nHTTP:%{http_code}`n" -X POST "http://localhost:3000/api/auth/login" -H "Content-Type: application/json" --data-raw $body
