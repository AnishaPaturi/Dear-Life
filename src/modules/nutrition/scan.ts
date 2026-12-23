export async function decodeProduct(file: File) {
  const Detector = (window as unknown as { BarcodeDetector?: new () => {
    detect: (image: ImageBitmap) => Promise<{rawValue: string}[]>
  } }).BarcodeDetector;
  if (Detector && typeof createImageBitmap === 'function') {
    try {
      const image = await createImageBitmap(file);
      try {
        const results = await new Detector().detect(image);
        const code = results.find(result => /^\d{8,14}$/.test(result.rawValue))?.rawValue;
        if (code) return code;
      } finally { image.close(); }
    } catch { /* Some browsers expose the detector without supporting retail formats. */ }
  }
  const { BrowserMultiFormatReader, BarcodeFormat, DecodeHintType } = await import('@zxing/library');
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.ITF]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  const reader = new BrowserMultiFormatReader(hints);
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    return reader.decode(image).getText();
  } finally {
    URL.revokeObjectURL(url);
    reader.reset();
  }
}
