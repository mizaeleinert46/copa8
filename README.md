# Minha Figurinha Copa 2026

Projeto pronto para deploy na Netlify.

## Estrutura

- `public/index.html`: funil completo em arquivo unico.
- `netlify/functions/figurinha.js`: function que chama a OpenAI sem expor a chave no navegador.
- `netlify.toml`: configuracao da Netlify.

## Variaveis na Netlify

Configure em Site configuration > Environment variables:

- `OPENAI_API_KEY`: sua chave da OpenAI.
- `OPENAI_MODEL`: opcional. Padrao: `gpt-image-2`.

## Deploy

Importante: Netlify Functions geralmente nao funcionam em deploy manual por drag-and-drop simples. Se aparecer 404 em `/.netlify/functions/figurinha`, a function nao foi publicada.

Opção recomendada, via Git:

1. Conecte este projeto a um repositorio Git.
2. Configure `OPENAI_API_KEY`.
3. Faça deploy.

Opção via CLI:

```bash
npm install -g netlify-cli
netlify deploy --prod --dir=public --functions=netlify/functions
```

O HTML ja usa `/.netlify/functions/figurinha` como proxy padrao.
