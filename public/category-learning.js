export const isLearningCategory = (state, lang, path) =>
  (state.categoryState?.[lang]?.activePaths || []).includes(path);

export function categoryLearningStatus(layout, path, paths) {
  const scope=paths.filter(p=>p===path || p.startsWith(path+'::'));
  const active=new Set(layout.activePaths || []);
  const count=scope.filter(p=>active.has(p)).length;
  return count===scope.length && count>0 ? 'active' : count ? 'partial' : 'inactive';
}
export function setCategoryLearning(layout, path, paths, enabled, now=Date.now()) {
  const active=new Set(layout.activePaths || []);
  for (const p of paths.filter(p=>p===path || p.startsWith(path+'::')))
    enabled ? active.add(p) : active.delete(p);
  return {...layout,paths:[...new Set([...(layout.paths || []),...paths])],activePaths:[...active].sort(),updatedAt:now};
}
