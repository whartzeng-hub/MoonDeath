export interface Point { x:number; y:number }
export interface Rect extends Point { width:number; height:number }

export function fits(point: Point, walls: Rect[], width: number, height: number) {
  const {x,y} = point;
  return x >= 10 && y >= 12 && x <= width-10 && y <= height-2 &&
    !walls.some(w => x+10>w.x && x-10<w.x+w.width && y+2>w.y && y-12<w.y+w.height);
}

// Leave room for the four-pixel turn tolerance. Grazing the exact corner
// of a wall can otherwise pass a grid test but stop Arcade at the bend.
export function route(origin: Point, target: Point, walls: Rect[], width: number, height: number): Point[] {
  const step = 12;
  const buffer = walls.map(w=>({x:w.x-5,y:w.y-5,width:w.width+10,height:w.height+10}));
  const cols = Math.floor(width / step);
  const rows = Math.floor(height / step);
  const point = (i: number) => ({x:i%cols*step+6, y:Math.floor(i/cols)*step+6});
  const start = Math.floor(origin.y / step)*cols + Math.floor(origin.x / step);
  const previous = new Int32Array(rows * cols).fill(-1);
  let nearest = start;
  let distance = Infinity;
  const queue = [start];
  previous[start] = start;
  for (const i of queue) {
    const p = point(i);
    const d = Math.hypot(p.x-target.x,p.y-target.y);
    if (d < distance) {
      nearest = i;
      distance = d;
      if (distance < step * .71) break;
    }
    for (const next of [i-1,i+1,i-cols,i+cols]) {
      if (previous[next] !== -1 || Math.abs(i%cols-next%cols)>1 || !fits(point(next),buffer,width,height)) continue;
      previous[next] = i;
      queue.push(next);
    }
  }
  const result: Point[] = [];
  for (let i=nearest;i!==start;i=previous[i]) result.push(point(i));
  if (fits(point(start),walls,width,height)) result.push(point(start));
  return result.reverse().filter((_p,i,a) => !i || i===a.length-1 ||
    (a[i-1].x !== a[i+1].x && a[i-1].y !== a[i+1].y));
}
