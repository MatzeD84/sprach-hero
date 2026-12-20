import { pendingRetryIds } from "./session.js?v=3f0961b43981923e";
import {isLearningDue} from './learning.js?v=a667b8e776055796';
export const categoryLabel = (path) => path.split("::").join(" › ");
export const categoryOptionLabel = (path) =>
  "\u00a0\u00a0".repeat(Math.min(5, path.split("::").length - 1)) +
  categoryLabel(path);
export function makeCategoryPath(name, parent = "") {
  name = name.trim();
  if (!name || name.includes("::") || name.length > 80)
    throw Error(
      "Bitte einen Kategorienamen mit höchstens 80 Zeichen eingeben. Die übergeordnete Kategorie separat auswählen.",
    );
  const path = parent ? parent + "::" + name : name;
  if (
    path.length > 2000 ||
    path.split("::").length > 30 ||
    path.split("::").some((p) => !p.trim() || p.length > 80)
  )
    throw Error("Die Kategorienstruktur ist zu tief oder ungültig.");
  return path;
}
const collator = new Intl.Collator("de", {
  numeric: true,
  sensitivity: "base",
});
export const parentPath = (path) => path.split("::").slice(0, -1).join("::");
export const leafName = (path) => path.split("::").at(-1);
export const within = (path, root) =>
  path === root || path.startsWith(root + "::");
export function categoryPaths(cards, paths = []) {
  const result = new Set();
  for (const path of [...paths, ...cards.map((c) => c.category)]) {
    if (
      typeof path !== "string" ||
      !path ||
      path.split("::").some((part) => !part.trim())
    )
      continue;
    const parts = path.split("::");
    for (let i = 1; i <= parts.length; i++)
      result.add(parts.slice(0, i).join("::"));
  }
  return [...result];
}
export function vocabularyCategoryPaths(cards,paths=[]) {
  const vocabulary=cards.filter(c=>!['dialogue','grammar'].includes(c.kind));
  const dialogues=cards.filter(c=>['dialogue','grammar'].includes(c.kind));
  const vocabularyPaths=new Set(categoryPaths(vocabulary));
  const otherPaths=new Set(categoryPaths(dialogues));
  const visible=categoryPaths(cards,paths).filter(path=>
    vocabularyPaths.has(path) || !otherPaths.has(path) && path!=='Grammatik' && !path.startsWith('Grammatik::'));
  // Keep the ancestors of deliberately empty categories too.
  return categoryPaths(vocabulary,visible);
}
export function categoryTree(
  cards,
  events,
  state = {},
  progress = {},
  now = Date.now(),
) {
  const retries = pendingRetryIds(events);
  const paths = categoryPaths(cards, state.paths);
  const practiced = new Set(events.map((e) => e.cardId));
  const order = state.order || [];
  const compare = (a, b) =>
    state.sort === "manual"
      ? (order.indexOf(a) < 0 ? Infinity : order.indexOf(a)) -
          (order.indexOf(b) < 0 ? Infinity : order.indexOf(b)) ||
        collator.compare(leafName(a), leafName(b))
      : collator.compare(leafName(a), leafName(b));
  const childPaths = new Map(), counts = new Map();
  for (const path of paths) {
    const parent=parentPath(path);
    if(!childPaths.has(parent))childPaths.set(parent,[]);
    childPaths.get(parent).push(path);
    counts.set(path,{total:0,fresh:0,due:0});
  }
  for(const card of cards){
    const value=progress[card.id], seen=practiced.has(card.id);
    const fresh=!value?.excluded && (!seen || value?.newDirections>0);
    const due=seen && isLearningDue(value,value?.retry ?? retries.has(card.id),now);
    for(let path=card.category;path;path=parentPath(path)){
      const count=counts.get(path);
      if(!count)continue;
      count.total++;
      if(fresh)count.fresh++;
      if(due)count.due++;
    }
  }
  function children(parent = "") {
    return (childPaths.get(parent)||[]).sort(compare).map(path=>({
      path,name:leafName(path),...counts.get(path),children:children(path),
    }));
  }
  return children();
}
export function relocate(cards, state, source, destination) {
  const paths = categoryPaths(cards, state.paths);
  if (
    !paths.includes(source) ||
    !destination ||
    (within(destination, source) && destination !== source)
  )
    throw Error("Eine Kategorie kann nicht in sich selbst verschoben werden.");
  if (source === destination) return { cards, state };
  if (paths.includes(destination))
    throw Error(
      "An diesem Ort gibt es bereits eine Kategorie mit diesem Namen.",
    );
  const rewrite = (p) =>
    within(p, source) ? destination + p.slice(source.length) : p;
  return {
    cards: cards.map((c) => ({ ...c, category: rewrite(c.category) })),
    state: {
      ...state,
      paths: paths.map(rewrite),
      order: (state.order || []).map(rewrite),
      activePaths: (state.activePaths || []).map(rewrite),
      ...(state.learningOrder?{learningOrder:state.learningOrder.map(rewrite)}:{}),
    },
  };
}
export function relocateMany(cards,state,selected,parent='') {
  const paths=categoryPaths(cards,state.paths),unique=[...new Set(selected)];
  if(!unique.length)throw Error('Bitte mindestens eine Kategorie auswählen.');
  if(unique.some(p=>!paths.includes(p)) || (parent && !paths.includes(parent)))
    throw Error('Die Kategorieauswahl hat sich geändert. Bitte erneut auswählen.');
  const roots=unique.filter(p=>!unique.some(other=>other!==p && within(p,other)));
  if(parent && roots.some(p=>within(parent,p)))
    throw Error('Das Ziel darf nicht in einer ausgewählten Kategorie oder ihrer Unterkategorie liegen.');
  const moves=roots.map(source=>({source,destination:makeCategoryPath(leafName(source),parent)}));
  const rewrite=p=>{
    const move=moves.find(m=>within(p,m.source));
    return move ? move.destination+p.slice(move.source.length) : p;
  };
  const destinations=paths.map(rewrite);
  if(new Set(destinations).size!==destinations.length)
    throw Error('Am Ziel würden gleichnamige Kategorien entstehen. Bitte zuerst die betroffenen Kategorien umbenennen.');
  for(const path of destinations)makeCategoryPath(leafName(path),parentPath(path));
  return {cards:cards.map(c=>({...c,category:rewrite(c.category)})),state:{...state,paths:destinations,order:(state.order || []).map(rewrite),activePaths:(state.activePaths || []).map(rewrite),...(state.learningOrder?{learningOrder:state.learningOrder.map(rewrite)}:{})}};
}
export function removeCategory(cards, state, path, removeCards = false) {
  const fallback =
    parentPath(path) ||
    (path === "Ohne Kategorie" ? "Unsortiert" : "Ohne Kategorie");
  return {
    cards: removeCards
      ? cards.filter((c) => !within(c.category, path))
      : cards.map((c) =>
          within(c.category, path) ? { ...c, category: fallback } : c,
        ),
    state: {
      ...state,
      paths: categoryPaths(cards, state.paths).filter((p) => !within(p, path)),
      order: (state.order || []).filter((p) => !within(p, path)),
      activePaths: (state.activePaths || []).filter((p) => !within(p, path)),
      ...(state.learningOrder?{learningOrder:state.learningOrder.filter(p=>!within(p,path))}:{}),
    },
  };
}
export function reorder(cards, state, source, target, after = false) {
  if (source === target) return { cards, state };
  const destination = [parentPath(target), leafName(source)]
    .filter(Boolean)
    .join("::");
  const moved = relocate(cards, state, source, destination);
  const order = categoryPaths(moved.cards, moved.state.paths).sort((a, b) =>
    collator.compare(a, b),
  );
  // Preserve the current sibling order before inserting the moved category.
  const flatten = (nodes) =>
    nodes.flatMap((n) => [n.path, ...flatten(n.children)]);
  const existing = flatten(categoryTree(moved.cards, [], moved.state));
  const list = [...new Set([...existing, ...order])].filter(
    (p) => p !== destination,
  );
  list.splice(list.indexOf(target) + (after ? 1 : 0), 0, destination);
  return {
    cards: moved.cards,
    state: { ...moved.state, sort: "manual", order: list },
  };
}
