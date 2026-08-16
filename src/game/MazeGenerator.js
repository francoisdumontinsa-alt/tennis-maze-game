// DFS maze generator + BFS pathfinder

const DIRS = [
  { dr: -1, dc: 0, d: 'n', od: 's' },
  { dr:  1, dc: 0, d: 's', od: 'n' },
  { dr:  0, dc: -1, d: 'w', od: 'e' },
  { dr:  0, dc:  1, d: 'e', od: 'w' },
];

// Returns maze[row][col] = { n, s, e, w: boolean (true = open wall) }
// difficulty: 'easy' adds extra passages, 'hard' = pure DFS (most walls)
export function generateMaze(rows, cols, difficulty = 'medium') {
  const maze = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ n: false, s: false, e: false, w: false }))
  );
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

  // Random DFS starting from a random cell
  const startR = Math.floor(Math.random() * rows);
  const startC = Math.floor(Math.random() * cols);
  const stack = [{ r: startR, c: startC }];
  visited[startR][startC] = true;

  while (stack.length > 0) {
    const { r, c } = stack[stack.length - 1];
    const nbrs = DIRS.filter(({ dr, dc }) => {
      const nr = r + dr, nc = c + dc;
      return nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc];
    });

    if (nbrs.length === 0) {
      stack.pop();
    } else {
      const { dr, dc, d, od } = nbrs[Math.floor(Math.random() * nbrs.length)];
      maze[r][c][d] = true;
      maze[r + dr][c + dc][od] = true;
      visited[r + dr][c + dc] = true;
      stack.push({ r: r + dr, c: c + dc });
    }
  }

  // Extra passages to open the maze based on difficulty
  const extra = difficulty === 'easy' ? 0.40 : difficulty === 'medium' ? 0.18 : 0.0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      if (!maze[r][c].e && Math.random() < extra) {
        maze[r][c].e = true;
        maze[r][c + 1].w = true;
      }
    }
    if (r < rows - 1) {
      for (let c = 0; c < cols; c++) {
        if (!maze[r][c].s && Math.random() < extra) {
          maze[r][c].s = true;
          maze[r + 1][c].n = true;
        }
      }
    }
  }

  return maze;
}

// BFS shortest path from (sr,sc) to (er,ec).
// Returns array of {r,c} steps (not including start, including end).
// Returns [] if already there, or the best path found.
export function bfsPath(maze, rows, cols, sr, sc, er, ec) {
  if (sr === er && sc === ec) return [];

  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const prev    = Array.from({ length: rows }, () => Array(cols).fill(null));
  const queue   = [{ r: sr, c: sc }];
  visited[sr][sc] = true;

  while (queue.length > 0) {
    const { r, c } = queue.shift();

    for (const { dr, dc, d } of DIRS) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (visited[nr][nc]) continue;
      if (!maze[r][c][d]) continue; // wall is closed

      visited[nr][nc] = true;
      prev[nr][nc] = { r, c };
      queue.push({ r: nr, c: nc });

      if (nr === er && nc === ec) {
        // Reconstruct path
        const path = [];
        let cur = { r: nr, c: nc };
        while (cur.r !== sr || cur.c !== sc) {
          path.unshift(cur);
          cur = prev[cur.r][cur.c];
        }
        return path;
      }
    }
  }

  return []; // no path (shouldn't happen in a connected maze)
}

// Manhattan distance between two cells (for hit quality check, ignoring walls)
export function cellDist(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
}
