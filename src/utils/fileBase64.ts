export const extractBase64FromDataUrl = (dataUrl: string): string => {
  const commaIndex = dataUrl.indexOf(",");
  return commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
};

export const readBlobAsBase64 = (
  blob: Blob,
): Promise<{ base64: string; dataUrl: string }> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      resolve({
        base64: extractBase64FromDataUrl(dataUrl),
        dataUrl,
      });
    };
    reader.onerror = () => reject(new Error("Gagal membaca file atau rekaman"));
    reader.readAsDataURL(blob);
  });
