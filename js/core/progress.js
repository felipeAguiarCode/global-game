// Learn path linear + fila de erros para a prática.

/** Lista plana de nós na ordem do caminho, com referência à unidade. */
export function flattenCourse(course) {
  const out = [];
  for (const section of course.sections) {
    for (const unit of section.units) {
      unit.nodes.forEach((node, i) => out.push({ ...node, unitId: unit.id, sectionId: section.id, indexInUnit: i }));
    }
  }
  return out;
}

/** 'done' | 'current' | 'locked' para cada nó (linear). */
export function nodeStatuses(flat, completed) {
  const done = new Set(completed);
  const map = {};
  let currentAssigned = false;
  for (const node of flat) {
    if (done.has(node.id)) map[node.id] = 'done';
    else if (!currentAssigned) {
      map[node.id] = 'current';
      currentAssigned = true;
    } else map[node.id] = 'locked';
  }
  return map;
}

export function currentNode(flat, completed) {
  const done = new Set(completed);
  return flat.find((n) => !done.has(n.id)) ?? null;
}

export function isCourseComplete(flat, completed) {
  return currentNode(flat, completed) === null;
}

export function recordMistake(mistakes, key, now, max) {
  const list = mistakes.filter((m) => m.key !== key);
  const prev = mistakes.find((m) => m.key === key);
  list.unshift({ key, count: (prev?.count ?? 0) + 1, lastWrongAt: now });
  return list.slice(0, max);
}

/** Acerto na prática reduz o peso do erro; zerado, sai da fila. */
export function resolveMistake(mistakes, key) {
  return mistakes
    .map((m) => (m.key === key ? { ...m, count: m.count - 1 } : m))
    .filter((m) => m.count > 0);
}

/** Chaves priorizadas para a prática: mais erros primeiro, depois mais recentes. */
export function prioritizedMistakes(mistakes, limit) {
  return [...mistakes]
    .sort((a, b) => b.count - a.count || b.lastWrongAt - a.lastWrongAt)
    .slice(0, limit)
    .map((m) => m.key);
}
