export interface BlocklistEntry {
  id: string;
  term: string;
  category: string;
  enabled: boolean;
}

export interface TopicMatch {
  term: string;
  category: string;
  matched: string;
  start: number;
  end: number;
}

interface AhoNode {
  children: Map<string, AhoNode>;
  fail: AhoNode | null;
  output: { term: string; category: string }[];
  depth: number;
}

function buildAhoCorasick(patterns: { term: string; category: string }[]): AhoNode {
  const root: AhoNode = { children: new Map(), fail: null, output: [], depth: 0 };

  // Build trie
  for (const { term, category } of patterns) {
    let node = root;
    for (const ch of term.toLowerCase()) {
      if (!node.children.has(ch)) {
        node.children.set(ch, {
          children: new Map(),
          fail: null,
          output: [],
          depth: node.depth + 1,
        });
      }
      node = node.children.get(ch)!;
    }
    node.output.push({ term, category });
  }

  // Build failure links (BFS)
  const queue: AhoNode[] = [];
  for (const child of Array.from(root.children.values())) {
    child.fail = root;
    queue.push(child);
  }

  while (queue.length > 0) {
    const r = queue.shift()!;
    for (const [ch, child] of Array.from(r.children)) {
      queue.push(child);
      let f = r.fail;
      while (f !== null && !f.children.has(ch)) {
        f = f.fail;
      }
      child.fail = f?.children.get(ch) ?? root;
      child.output = [...child.output, ...(child.fail?.output ?? [])];
    }
  }

  return root;
}

export function createBlocklistMatcher(entries: BlocklistEntry[]) {
  const enabled = entries.filter((e) => e.enabled && e.term.length > 0);
  if (enabled.length === 0) {
    return {
      search: (_text: string): TopicMatch[] => [],
    };
  }

  const patterns = enabled.map((e) => ({ term: e.term.toLowerCase(), category: e.category }));
  const root = buildAhoCorasick(patterns);
  // Keep a lookup from lowercase term back to the display term + category
  const termMap = new Map<string, { term: string; category: string }>();
  for (const e of enabled) {
    const key = e.term.toLowerCase();
    if (!termMap.has(key)) {
      termMap.set(key, { term: e.term, category: e.category });
    }
  }

  return {
    search(text: string): TopicMatch[] {
      const matches: TopicMatch[] = [];
      let node = root;
      const lower = text.toLowerCase();

      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        while (node !== root && !node.children.has(ch)) {
          node = node.fail!;
        }
        node = node.children.get(ch) ?? root;

        if (node.output.length > 0) {
          for (const out of node.output) {
            const info = termMap.get(out.term);
            if (!info) continue;
            const end = i + 1;
            const start = end - out.term.length;
            matches.push({
              term: info.term,
              category: info.category,
              matched: text.slice(start, end),
              start,
              end,
            });
          }
        }
      }

      // Deduplicate by position
      const seen = new Set<string>();
      return matches.filter((m) => {
        const key = `${m.start}:${m.end}:${m.term}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
  };
}
