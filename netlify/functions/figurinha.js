const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const DEFAULT_IMAGE_MODEL = "gpt-image-2";

function json(statusCode, body) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(body)
  };
}

function safeText(value, maxLength = 120) {
  return String(value || "")
    .replace(/[<>"'&]/g, "")
    .trim()
    .slice(0, maxLength);
}

function buildPrompt(data) {
  const nome = safeText(data.nome, 50);
  const clube = safeText(data.clube, 60);
  const idade = safeText(data.idade, 12);
  const peso = safeText(data.peso, 8);
  const altura = safeText(data.altura, 8);

  return [
    "Transforme a pessoa da foto em uma figurinha vertical de album da Copa do Mundo 2026.",
    "Preserve o rosto, sorriso, expressao, cabelo, tom de pele e identidade visual da pessoa da foto. A pessoa deve continuar reconhecivel.",
    "Recorte a pessoa em meio corpo, olhando para a camera, em pose de jogador de futebol.",
    `Use uniforme amarelo e verde inspirado no Brasil, com estilo esportivo e detalhes personalizados do clube ${clube}.`,
    `Inclua na parte inferior da figurinha os dados: nome ${nome}, idade ${idade} anos, peso ${peso} kg, altura ${altura} cm.`,
    "Layout parecido com card colecionavel da Copa: fundo azul turquesa, numero 26 grande ao fundo, detalhes verdes e amarelos, faixa inferior com dados, acabamento brilhante, nitido e premium.",
    "Formato vertical 2:3, pronto para album e compartilhamento.",
    "Nao inclua marca d'agua. Nao inclua logos oficiais de marcas comerciais."
  ].join(" ");
}

function parseImageDataUrl(dataUrl) {
  const value = String(dataUrl || "");
  const match = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  return match ? { mimeType: match[1], base64: match[2] } : null;
}

function dataUrlToFile(dataUrl) {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) return null;

  const bytes = Buffer.from(parsed.base64, "base64");
  const extension = parsed.mimeType.includes("png")
    ? "png"
    : parsed.mimeType.includes("webp")
      ? "webp"
      : "jpg";

  return {
    blob: new Blob([bytes], { type: parsed.mimeType }),
    filename: `foto-rosto.${extension}`
  };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };

  if (event.httpMethod !== "POST") {
    return json(405, { error: "Metodo nao permitido" });
  }

  const apiKey = (process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) {
    return json(500, { error: "OPENAI_API_KEY nao configurada na Netlify." });
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const fotoDataUrl = body.fotoDataUrl || body.foto || "";
    const imageFile = dataUrlToFile(fotoDataUrl);

    if (!imageFile) {
      return json(400, { error: "Envie uma foto valida em base64." });
    }

    const form = new FormData();
    form.append("model", process.env.OPENAI_MODEL || DEFAULT_IMAGE_MODEL);
    form.append("prompt", buildPrompt(body));
    form.append("image", imageFile.blob, imageFile.filename);
    form.append("size", "1024x1536");
    form.append("quality", "medium");
    form.append("n", "1");

    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      body: form
    });

    const result = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        return json(401, {
          error: "Chave da OpenAI invalida ou revogada. Gere uma nova chave e atualize OPENAI_API_KEY."
        });
      }

      return json(response.status, {
        error: result && result.error && result.error.message ? result.error.message : "Falha ao gerar imagem."
      });
    }

    const generated = result && result.data && result.data[0] && (result.data[0].b64_json || result.data[0].b64);

    if (!generated) {
      return json(502, { error: "A OpenAI nao retornou uma imagem." });
    }

    return json(200, {
      imageBase64: generated,
      mimeType: "image/png",
      stickerId: `fig_${Date.now()}`
    });
  } catch (error) {
    return json(500, { error: error.message || "Erro interno ao gerar figurinha." });
  }
};


