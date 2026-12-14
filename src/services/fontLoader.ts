let fontLoadingPromise: Promise<boolean> | null = null;
let fontLoaded = false;

/**
 * 懶載入開源「注音芫荽 (BpmfIansui)」字型。
 * 五年級或關閉注音時完全不會發起網路請求；開啟注音時下載一次並由瀏覽器永久快取。
 */
export async function ensureZhuyinFontLoaded(): Promise<boolean> {
  if (fontLoaded) return true;
  if (fontLoadingPromise) return fontLoadingPromise;

  fontLoadingPromise = (async () => {
    try {
      const fontUrl = `${import.meta.env.BASE_URL}fonts/BpmfIansui-Regular.ttf`;
      const face = new FontFace('BpmfIansui', `url("${fontUrl}")`, {
        weight: '400',
        style: 'normal',
        display: 'swap',
      });
      const loaded = await face.load();
      document.fonts.add(loaded);
      fontLoaded = true;
      return true;
    } catch (err) {
      console.warn('無法載入注音字型 BpmfIansui：', err);
      fontLoadingPromise = null;
      return false;
    }
  })();

  return fontLoadingPromise;
}

export function isZhuyinFontReady(): boolean {
  return fontLoaded;
}
