export const isLearningCategory = (state, lang, path) =>
  (state.categoryState?.[lang]?.activePaths || []).includes(path);

// Match the collection's depth-first sibling order when importing old activations.
export function learningCategoryOrder(layout,paths=[]) {
  const active=new Set(layout.activePaths||[]),all=new Set();
  for(const path of [...(layout.paths||[]),...paths,...active]){
    const parts=path.split('::');for(let i=1;i<=parts.length;i++)all.add(parts.slice(0,i).join('::'));
  }
  const manual=layout.order||[],rank=p=>manual.includes(p)?manual.indexOf(p):Infinity;
  const parent=p=>p.split('::').slice(0,-1).join('::'),leaf=p=>p.split('::').at(-1);
  const compare=(a,b)=>(layout.sort==='manual'?rank(a)-rank(b):0)||leaf(a).localeCompare(leaf(b),'de',{numeric:true,sensitivity:'base'});
  const walk=p=>[...all].filter(c=>parent(c)===p).sort(compare).flatMap(c=>[c,...walk(c)]);
  return [...new Set([...(layout.learningOrder||[]),...walk('')])].filter(p=>active.has(p));
}

export function categoryLearningStatus(layout, path, paths) {
  const scope=paths.filter(p=>p===path || p.startsWith(path+'::'));
  const active=new Set(layout.activePaths || []);
  const count=scope.filter(p=>active.has(p)).length;
  return count===scope.length && count>0 ? 'active' : count ? 'partial' : 'inactive';
}
export function setCategoryLearning(layout, path, paths, enabled, now=Date.now()) {
  const previous=learningCategoryOrder(layout,paths),active=new Set(previous);
  const scope=paths.filter(p=>p===path || p.startsWith(path+'::'));
  const ordered=learningCategoryOrder({...layout,activePaths:scope,learningOrder:[]},paths);
  for (const p of ordered)
    enabled ? active.add(p) : active.delete(p);
  return {...layout,paths:[...new Set([...(layout.paths || []),...paths])],activePaths:[...active],learningOrder:[...active],updatedAt:now};
}
