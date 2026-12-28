const ALLOWED_TAGS = new Set([
  "p",
  "div",
  "br",
  "span",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "img",
  "h1",
  "h2",
  "h3",
  "h4",
]);

const SKIP_SUBTREE_TAGS = new Set(["script", "style", "meta", "link", "title", "head"]);

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|bmp);base64,/i.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return false;
}

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent ?? "");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as HTMLElement;
  const rawTag = el.tagName.toLowerCase();

  if (SKIP_SUBTREE_TAGS.has(rawTag)) {
    return null;
  }

  let targetTag = rawTag;
  const styleWeight = el.style?.fontWeight?.toLowerCase() ?? "";
  // Google Docs envuelve todo el fragmento copiado en <b style="font-weight:normal">
  if (rawTag === "b" && (styleWeight === "normal" || styleWeight === "400")) {
    targetTag = "span";
  }

  if (!ALLOWED_TAGS.has(targetTag)) {
    const fragment = doc.createDocumentFragment();
    el.childNodes.forEach((child) => {
      const sanitizedChild = sanitizeNode(child, doc);
      if (sanitizedChild) fragment.appendChild(sanitizedChild);
    });
    return fragment;
  }

  if (targetTag === "img") {
    const src = el.getAttribute("src") ?? "";
    if (!isSafeImageSrc(src)) return null;
    const img = doc.createElement("img");
    img.setAttribute("src", src.trim());
    const alt = el.getAttribute("alt");
    if (alt) img.setAttribute("alt", alt);
    const widthAttr = el.getAttribute("width") || el.style?.width?.replace(/px$/i, "");
    const heightAttr = el.getAttribute("height") || el.style?.height?.replace(/px$/i, "");
    if (widthAttr && /^\d+(\.\d+)?$/.test(widthAttr.trim())) {
      img.setAttribute("width", String(Math.round(Number(widthAttr))));
    }
    if (heightAttr && /^\d+(\.\d+)?$/.test(heightAttr.trim())) {
      img.setAttribute("height", String(Math.round(Number(heightAttr))));
    }
    return img;
  }

  const cleanEl = doc.createElement(targetTag);
  const inlineStyles: string[] = [];

  const align = (el.style?.textAlign || el.getAttribute("align") || "").toLowerCase();
  if (align === "left" || align === "center" || align === "right" || align === "justify") {
    inlineStyles.push(`text-align:${align}`);
  }
  if (styleWeight === "bold" || styleWeight === "700" || styleWeight === "600") {
    inlineStyles.push("font-weight:bold");
  }
  if (el.style?.fontStyle?.toLowerCase() === "italic") {
    inlineStyles.push("font-style:italic");
  }
  if (el.style?.textDecoration?.toLowerCase().includes("underline")) {
    inlineStyles.push("text-decoration:underline");
  }
  if (inlineStyles.length > 0) {
    cleanEl.setAttribute("style", inlineStyles.join(";"));
  }

  el.childNodes.forEach((child) => {
    const sanitizedChild = sanitizeNode(child, doc);
    if (sanitizedChild) cleanEl.appendChild(sanitizedChild);
  });

  return cleanEl;
}

export function sanitizePastedHeaderHtml(rawHtml: string): string {
  if (typeof window === "undefined" || !rawHtml.trim()) {
    return "";
  }
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, "text/html");
  const container = parsed.createElement("div");

  parsed.body.childNodes.forEach((child) => {
    const sanitized = sanitizeNode(child, parsed);
    if (sanitized) container.appendChild(sanitized);
  });

  const text = (container.textContent ?? "").trim();
  const hasImage = container.querySelector("img") !== null;
  if (!text && !hasImage) {
    return "";
  }
  return container.innerHTML;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("No se pudo leer la imagen."));
      }
    };
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

export async function tryInlineImageUrls(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute("src") ?? "";
      if (!src.startsWith("http")) return;
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const blob = await res.blob();
        const file = new File([blob], "header-image.png", { type: blob.type || "image/png" });
        const dataUrl = await fileToDataUrl(file);
        img.setAttribute("src", dataUrl);
      } catch {
        // Si CORS bloquea la descarga en el navegador, se conserva la URL para el backend.
      }
    })
  );
}
