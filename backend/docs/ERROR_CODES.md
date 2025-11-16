# Padrão de Erros da API

Formato base:
```json
{
  "error": true,
  "message": "Mensagem humana",
  "code": "CODIGO",
  "requestId": "uuid",
  "fieldErrors": { "campo": "mensagem" }
}
```

Códigos padronizados:
- `BAD_REQUEST` (400): dados inválidos (pode incluir `fieldErrors`).
- `UNAUTHENTICATED` (401): não autenticado.
- `FORBIDDEN` (403): sem permissão.
- `CSRF_FAILED` (403): falha de verificação CSRF.
- `NOT_FOUND` (404): recurso/endpoint não encontrado.
- `INTERNAL_ERROR` (500): erro interno.

Observações:
- Em **development**, respostas 5xx incluem `stack` para facilitar depuração.
- Todas as respostas trazem `requestId` (`X-Request-Id`) para correlação de logs.
