export interface Sprites {
  bird: HTMLImageElement;
  topPipe: HTMLImageElement;
  bottomPipe: HTMLImageElement;
  bg: HTMLImageElement;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export async function loadSprites(): Promise<Sprites> {
  const [bird, topPipe, bottomPipe, bg] = await Promise.all([
    loadImage("./classic/flappybird.png"),
    loadImage("./classic/toppipe.png"),
    loadImage("./classic/bottompipe.png"),
    loadImage("./classic/flappybirdbg.png"),
  ]);
  return { bird, topPipe, bottomPipe, bg };
}

export const SKIN_TINT: Record<string, string | null> = {
  "classic-bird": null,
  "saffron-bird": "#ff9a3c",
  "peacock-bird": "#3ec6c0",
  "gold-hamsa": "#ffd45a",
};
