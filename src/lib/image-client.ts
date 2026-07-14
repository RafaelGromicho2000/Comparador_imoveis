"use client";

const MAX_DIMENSAO = 1280;
const QUALIDADE_JPEG = 0.82;

export interface ImagemProcessada {
  base64: string; // sem o prefixo data:...;base64,
  mediaType: "image/jpeg";
}

/**
 * Redimensiona uma imagem no browser (canvas) antes de a enviar ao servidor,
 * para manter o payload pequeno e o custo de tokens de visão sob controlo.
 */
export function processarImagem(file: File): Promise<ImagemProcessada> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Ficheiro de imagem inválido."));
      img.onload = () => {
        const escala = Math.min(1, MAX_DIMENSAO / Math.max(img.width, img.height));
        const largura = Math.round(img.width * escala);
        const altura = Math.round(img.height * escala);

        const canvas = document.createElement("canvas");
        canvas.width = largura;
        canvas.height = altura;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas não suportado neste navegador."));
          return;
        }
        ctx.drawImage(img, 0, 0, largura, altura);

        const dataUrl = canvas.toDataURL("image/jpeg", QUALIDADE_JPEG);
        const base64 = dataUrl.split(",")[1] ?? "";
        resolve({ base64, mediaType: "image/jpeg" });
      };
      img.src = leitor.result as string;
    };
    leitor.readAsDataURL(file);
  });
}
