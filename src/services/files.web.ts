// services/files.web.ts — guardar y abrir archivos desde el navegador.

export async function saveTextFile(name: string, content: string) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Contenido del archivo elegido, o null si se cancela. */
export function pickTextFile(maxBytes: number): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.display = "none";
    input.setAttribute("aria-label", "Archivo de copia");
    const finish = (file: File | undefined) => {
      input.remove();
      if (!file) resolve(null);
      else if (file.size > maxBytes) {
        reject(new Error("El archivo es demasiado grande."));
      } else file.text().then(resolve, reject);
    };
    input.onchange = () => finish(input.files?.[0]);
    input.oncancel = () => finish(undefined);
    // Safari solo avisa del cambio si el campo está en la página.
    document.body.appendChild(input);
    input.click();
  });
}
