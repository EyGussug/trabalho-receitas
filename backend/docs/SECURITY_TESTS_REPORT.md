# Relatório de Testes de Segurança

1) {"error":true,"message":"Falha de verificação CSRF. Atualize a página e tente novamente.","code":"CSRF_FAILED","requestId":"30e48502-e6b5-45d4-a212-f213e10b5267"}
HTTP:403

2) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\02_login_with_csrf.ps1
>>
HTTP/1.1 500 Internal Server Error
Content-Security-Policy: default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';object-src 'none';base-uri 'self';frame-ancestors 'none';font-src 'self' https: data:;form-action 'self';script-src-attr 'none';upgrade-insecure-requests
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Origin-Agent-Cluster: ?1
Referrer-Policy: no-referrer
Strict-Transport-Security: max-age=15552000; includeSubDomains
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: SAMEORIGIN
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
Vary: Origin, Accept-Encoding
Access-Control-Allow-Credentials: true
X-Request-Id: 9abf07c1-b6b1-45cb-b86d-a7071c3b7335
Content-Type: application/json; charset=utf-8
Content-Length: 1155
ETag: W/"483-O9PvdEBbDr7wZQVd2Rj0IcTvIOI"
Date: Tue, 07 Oct 2025 01:42:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":true,"message":"Erro interno","code":"INTERNAL_ERROR","requestId":"9abf07c1-b6b1-45cb-b86d-a7071c3b7335","stack":"SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)\n    at JSON.parse (<anonymous>)\n    at parse (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\types\\json.js:92:19)\n    at C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\read.js:128:18\n    at AsyncResource.runInAsyncScope (node:async_hooks:214:14)\n    at invokeCallback (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:238:16)\n    at done (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:227:7)\n    at IncomingMessage.onEnd (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:287:7)\n    at IncomingMessage.emit (node:events:519:28)\n    at endReadableNT (node:internal/streams/readable:1698:12)\n    at process.processTicksAndRejections (node:internal/process/task_queues:90:21)"}
error message
----- -------
 True N├úo autenticado


3) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\03_headers_check.ps1
>>
HTTP/1.1 200 OK
Content-Security-Policy: default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';object-src 'none';base-uri 'self';frame-ancestors 'none';font-src 'self' https: data:;form-action 'self';script-src-attr 'none';upgrade-insecure-requests
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Origin-Agent-Cluster: ?1
Referrer-Policy: no-referrer
Strict-Transport-Security: max-age=15552000; includeSubDomains
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: SAMEORIGIN
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
Vary: Origin, Accept-Encoding
Access-Control-Allow-Credentials: true
X-Request-Id: 7d44badb-0be0-4b92-b1fe-0258f3de4acb
RateLimit-Policy: 300;w=900
RateLimit-Limit: 300
RateLimit-Remaining: 293
RateLimit-Reset: 433
Content-Type: application/json; charset=utf-8
Content-Length: 65
ETag: W/"41-t/iDmVvV21d9YSFBIlJNlct2Lfs"
Date: Tue, 07 Oct 2025 01:44:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5


4) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\04_cookie_flags.ps1
>>
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100  1197  100  1155  100    42  77278   2810 --:--:-- --:--:-- --:--:-- 85500


5) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\05_rate_limit_login.ps1
>>
Tentativa 1
{"error":true,"message":"Erro interno","code":"INTERNAL_ERROR","requestId":"b91ccb3b-137a-4bc6-bed7-d7d609b34752","stack":"SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)\n    at JSON.parse (<anonymous>)\n    at parse (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\types\\json.js:92:19)\n    at C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\read.js:128:18\n    at AsyncResource.runInAsyncScope (node:async_hooks:214:14)\n    at invokeCallback (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:238:16)\n    at done (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:227:7)\n    at IncomingMessage.onEnd (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:287:7)\n    at IncomingMessage.emit (node:events:519:28)\n    at endReadableNT (node:internal/streams/readable:1698:12)\n    at process.processTicksAndRejections (node:internal/process/task_queues:90:21)"}  -> HTTP:500
Tentativa 2
{"error":true,"message":"Erro interno","code":"INTERNAL_ERROR","requestId":"eab14b52-f8bb-4dcc-b8be-55533e9f613f","stack":"SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)\n    at JSON.parse (<anonymous>)\n    at parse (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\types\\json.js:92:19)\n    at C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\read.js:128:18\n    at AsyncResource.runInAsyncScope (node:async_hooks:214:14)\n    at invokeCallback (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:238:16)\n    at done (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:227:7)\n    at IncomingMessage.onEnd (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:287:7)\n    at IncomingMessage.emit (node:events:519:28)\n    at endReadableNT (node:internal/streams/readable:1698:12)\n    at process.processTicksAndRejections (node:internal/process/task_queues:90:21)"}  -> HTTP:500
Tentativa 3
{"error":true,"message":"Erro interno","code":"INTERNAL_ERROR","requestId":"11cb72d6-6c18-405e-a0e2-5d10a4b0fe58","stack":"SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)\n    at JSON.parse (<anonymous>)\n    at parse (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\types\\json.js:92:19)\n    at C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\body-parser\\lib\\read.js:128:18\n    at AsyncResource.runInAsyncScope (node:async_hooks:214:14)\n    at invokeCallback (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:238:16)\n    at done (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:227:7)\n    at IncomingMessage.onEnd (C:\\Users\\Usúario\\Desktop\\Faculdade\\2025.2\\Trabalho\\backend\\node_modules\\raw-body\\index.js:287:7)\n    at IncomingMessage.emit (node:events:519:28)\n    at endReadableNT (node:internal/streams/readable:1698:12)\n    at process.processTicksAndRejections (node:internal/process/task_queues:90:21)"}  -> HTTP:50


6) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\06_sqli_login_probes.ps1
>> 
No C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts\06_sqli_login_probes.ps1:5 caractere:34
+   @{ email="admin@gussug.local\" OR 1=1 -- -"; password="x" }
+                                  ~~
Token 'OR' inesperado na expressão ou instrução.
No C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts\06_sqli_login_probes.ps1:5 caractere:33
+   @{ email="admin@gussug.local\" OR 1=1 -- -"; password="x" }
+                                 ~
O literal de hash estava incompleto.
No C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts\06_sqli_login_probes.ps1:11 caractere:83
+ ... t-Type: application/json" -H "X-CSRF-Token: $csrf" --data-raw "$body"
+                                                                         ~
A cadeia de caracteres não tem o terminador: ".
No C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts\06_sqli_login_probes.ps1:13 caractere:2
+
')' de fechamento ausente na subexpressão.
    + CategoryInfo          : ParserError: (:) [], ParseException
    + FullyQualifiedErrorId : UnexpectedToken


7) PS C:\Users\Usúario\Desktop\Faculdade\2025.2\Trabalho\backend\scripts> .\07_etag_304.ps1
>>
ETag encontrado: W/"2b-sqmkvhU1BPw+q16xsxnWhzh4Ygg"
HTTP/1.1 401 Unauthorized
Content-Security-Policy: default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';object-src 'none';base-uri 'self';frame-ancestors 'none';font-src 'self' https: data:;form-action 'self';script-src-attr 'none';upgrade-insecure-requests
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Origin-Agent-Cluster: ?1
Referrer-Policy: no-referrer
Strict-Transport-Security: max-age=15552000; includeSubDomains
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: SAMEORIGIN
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
Vary: Origin, Accept-Encoding
Access-Control-Allow-Credentials: true
X-Request-Id: 11b9b1a8-9c87-413a-bfae-2ed3491f2b13
RateLimit-Policy: 300;w=900
RateLimit-Limit: 300
RateLimit-Remaining: 288
RateLimit-Reset: 324
Content-Type: application/json; charset=utf-8
Content-Length: 43
ETag: W/"2b-sqmkvhU1BPw+q16xsxnWhzh4Ygg"
Date: Tue, 07 Oct 2025 01:45:58 GMT
Connection: keep-alive
Keep-Alive: timeout=5

