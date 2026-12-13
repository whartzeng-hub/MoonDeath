// The web build keeps normal relative URLs. In a file:// build the same keys
// point at embedded PNG data and Tiled JSON, avoiding local XHR restrictions.
const packed = document.getElementById('moondeath-assets');
const media: Record<string,string> = packed ? JSON.parse(packed.textContent!) : {};
packed?.remove();

export function imageUrl(path: string) {
  return media[path] ?? import.meta.env.BASE_URL + path;
}

export function tileData(path: string): object | string {
  return media[path] ? JSON.parse(media[path]) : import.meta.env.BASE_URL + path;
}
