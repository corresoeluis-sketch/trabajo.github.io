/* utils.js — helpers compartidos */
function throttle(fn, ms) {
  let last = 0;
  return function(...args) {
    const now = performance.now();
    if (now - last >= ms) { last = now; fn.apply(this, args); }
  };
}
let pageVisible = true;
document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; });
function buildGrid(nodes, cellSize) {
  const grid = {};
  nodes.forEach((n, i) => {
    const key = (n.x / cellSize | 0) + ',' + (n.y / cellSize | 0);
    if (!grid[key]) grid[key] = [];
    grid[key].push(i);
  });
  return grid;
}
