import { test } from "node:test";
import assert from "node:assert/strict";
import {categoryLearningStatus,setCategoryLearning,isLearningCategory,learningCategoryOrder} from './public/category-learning.js';
import {normalizeState,mergeStates} from './public/state.js';
import {defaults} from './public/data.js';
import {planBackup} from './public/backup.js';

test('legacy activations adopt collection order and later activations append without reordering',()=>{
 const paths=['Root','Root::Chapter 10','Root::Chapter 2','Root::Chapter 1','Other'];
 const layout={paths,activePaths:paths.slice(1,4).sort(),sort:'manual',order:['Root','Root::Chapter 2','Root::Chapter 1','Root::Chapter 10','Other']};
 const original=normalizeState({...defaults(),categoryState:{zh:layout}});
 assert.deepEqual(original.categoryState.zh.learningOrder,['Root::Chapter 2','Root::Chapter 1','Root::Chapter 10']);
 const activated=setCategoryLearning(original.categoryState.zh,'Other',paths,true,100);
 assert.deepEqual(activated.learningOrder,['Root::Chapter 2','Root::Chapter 1','Root::Chapter 10','Other']);
 assert.deepEqual(learningCategoryOrder({...activated,sort:'alpha',order:[]}),activated.learningOrder);
 const off=setCategoryLearning(activated,'Root::Chapter 1',paths,false,200),on=setCategoryLearning(off,'Root::Chapter 1',paths,true,300);
 assert.equal(on.learningOrder.at(-1),'Root::Chapter 1');
 const moved=relocate([],on,'Root::Chapter 2','Root::Renamed');assert.equal(moved.state.learningOrder[0],'Root::Renamed');
 assert.ok(!removeCategory([],on,'Other').state.learningOrder.includes('Other'));
 assert.deepEqual(learningCategoryOrder({paths,activePaths:paths.slice(1,4),sort:'alpha'}),['Root::Chapter 1','Root::Chapter 2','Root::Chapter 10']);
 const snapshot=normalizeState({...original,categoryState:{zh:activated}});
 assert.deepEqual(planBackup(original,snapshot).state.categoryState.zh.learningOrder,activated.learningOrder);
 assert.deepEqual(mergeStates(original,snapshot,original).state.categoryState.zh.learningOrder,activated.learningOrder);
});

test('category activation is explicit, includes existing children, and survives rename, sync and backup',()=>{
  const paths=['Root','Root::Child','Other'];
  const layout=setCategoryLearning({paths},'Root',paths,true,100);
  assert.deepEqual(layout.activePaths,['Root','Root::Child']);
  assert.equal(categoryLearningStatus(layout,'Root',paths),'active');
  assert.equal(categoryLearningStatus(layout,'Root',[...paths,'Root::New']),'partial');
  const state=normalizeState({...defaults(),categoryState:{zh:layout}});
  assert.equal(isLearningCategory(state,'zh','Root::New'),false);
  assert.equal(isLearningCategory(state,'en','Root'),false);
  const moved=relocate([{id:'x',category:'Root::Child'}],layout,'Root','Renamed');
  assert.deepEqual(moved.state.activePaths,['Renamed','Renamed::Child']);
  assert.deepEqual(removeCategory([],layout,'Root').state.activePaths,[]);
  const off=setCategoryLearning(layout,'Root',paths,false,200);
  assert.deepEqual(off.activePaths,[]);
  const original=normalizeState(defaults());
  assert.deepEqual(mergeStates(original,state,original).state.categoryState.zh.activePaths,layout.activePaths);
  assert.deepEqual(planBackup(original,state).state.categoryState.zh.activePaths,layout.activePaths);
});
import { createCollection, categoryVocabulary, vocabularyStages, matchesVocabularyPhase } from './public/collection.js';

test('phase filter matches either selected direction and excludes new and learned cards',()=>{
  assert.equal(matchesVocabularyPhase([undefined],'all'),true);
  assert.equal(matchesVocabularyPhase([undefined],'1'),false);
  assert.equal(matchesVocabularyPhase([{phase:1},{phase:3}],'3'),true);
  assert.equal(matchesVocabularyPhase([{phase:1},{phase:3}],'2'),false);
  assert.equal(matchesVocabularyPhase([{phase:7,learned:true}],'7'),false);
  assert.equal(matchesVocabularyPhase([{phase:0}],'1'),false);
});

test('vocabulary stages use configured day intervals without direction labels or duplicates',()=>{
  const intervals=[1,2,5,14,64,180,300];
  assert.deepEqual(vocabularyStages([undefined,undefined],intervals),[{label:'Neu',status:'new'}]);
  const stages=vocabularyStages([{phase:1,due:100},{phase:3,due:300}],intervals,200);
  assert.deepEqual(stages,[{label:'Lernstufe: 1 Tag',status:'due'},{label:'Lernstufe: 5 Tage',status:'learning'}]);
  assert.equal(vocabularyStages([{phase:7,learned:true}],intervals)[0].label,'Gelernt');
  assert.equal(vocabularyStages([{phase:0,due:100}],intervals,200)[0].label,'Wiederholung');
  assert.equal(vocabularyStages([{phase:1,due:300},{phase:1,due:100}],intervals,200).length,1);
});
import {
  categoryTree,
  relocate,
  relocateMany,
  reorder,
  removeCategory,
  categoryPaths,
  vocabularyCategoryPaths,
  categoryLabel,
  makeCategoryPath,
} from "./public/categories.js";
test("category forms compose names and parents without exposing internal separators", () => {
  assert.equal(makeCategoryPath(" Essen ", "Alltag"), "Alltag::Essen");
  assert.equal(categoryLabel("Alltag::Essen"), "Alltag › Essen");
  assert.throws(() => makeCategoryPath("Alltag::Essen"));
  assert.throws(() => makeCategoryPath("a".repeat(81)));
});
test('vocabulary categories hide dialogue-only branches, retain mixed branches and empty categories',()=>{
 const cards=[{id:'d',kind:'dialogue',category:'Dialoge::Milchtee'},{id:'v',category:'Vokabeln::Essen'},{id:'mixed-d',kind:'dialogue',category:'Gemeinsam::Dialog'},{id:'mixed-v',category:'Gemeinsam::Wörter'}];
 const explicit=['Dialoge','Dialoge::Milchtee','Vokabeln','Leer','Gemeinsam','Gemeinsam::Leer'];
 const visible=vocabularyCategoryPaths(cards,explicit);
 assert.ok(!visible.includes('Dialoge'));assert.ok(!visible.includes('Dialoge::Milchtee'));
 assert.ok(!visible.includes('Gemeinsam::Dialog'));assert.ok(visible.includes('Gemeinsam'));
 assert.ok(visible.includes('Leer'));assert.ok(visible.includes('Gemeinsam::Leer'));
 assert.ok(visible.includes('Vokabeln::Essen'));
 assert.ok(vocabularyCategoryPaths([...cards,{id:'ordinary',category:'Dialoge'}],explicit).includes('Dialoge'));
});
test('vocabulary collection renders and counts only its relevant categories without deleting shared data',()=>{
 const cards=[{id:'v',lang:'zh',category:'Wörter',word:'苹果',meaning:'Apfel'},{id:'d',kind:'dialogue',lang:'zh',category:'Dialoge',word:'Dialog',meaning:'Dialog'}];
 const layout={paths:['Wörter','Dialoge','Leer']},original=structuredClone(layout);
 const ui=createCollection({cards:[cards[0]],allCards:cards,events:[],state:layout,search:'',progress:{},languageName:()=> 'Chinesisch'});
 const html=ui.render();
 assert.ok(!html.includes('data-category="Dialoge"'));assert.ok(html.includes('data-category="Leer"'));
 assert.ok(html.includes('2 Kategorien'));assert.deepEqual(layout,original);
});

test('bulk move preserves cards, descendants, activation and order and leaves input unchanged',()=>{
  const cards=[{id:'one',category:'A::Child',favorite:true,image:'image'},{id:'two',category:'B'},{id:'three',category:'Other'}];
  const layout={paths:['A','A::Child','B','Other','Target'],order:['B','A','A::Child','Other','Target'],activePaths:['A::Child','B'],sort:'manual'};
  const original=structuredClone({cards,layout});
  const result=relocateMany(cards,layout,['A','A::Child','B','A'],'Target');
  assert.deepEqual(result.cards.map(c=>c.category),['Target::A::Child','Target::B','Other']);
  assert.deepEqual(result.cards[0],{...cards[0],category:'Target::A::Child'});
  assert.deepEqual(result.state.activePaths,['Target::A::Child','Target::B']);
  assert.deepEqual(result.state.order,['Target::B','Target::A','Target::A::Child','Other','Target']);
  assert.deepEqual({cards,layout},original);
  const top=relocateMany(result.cards,result.state,['Target::A','Target::B'],'');
  assert.deepEqual(top.cards,cards);
});
test('bulk move is atomic on collisions, cycles, missing categories and excessive depth',()=>{
  const cards=[{id:'x',category:'A::Child'}];
  const layout={paths:['A','A::Child','B','B::A','Target']};
  const original=structuredClone({cards,layout});
  for(const [sources,parent] of [[['A'],'A'],[['A'],'A::Child'],[['A'],'B'],[['A','B::A'],'Target'],[['Missing'],'Target'],[['A'],'Missing'],[[],'Target']])
    assert.throws(()=>relocateMany(cards,layout,sources,parent));
  assert.deepEqual({cards,layout},original);
  const deep=Array(29).fill('X').join('::');
  assert.throws(()=>relocateMany(cards,{paths:[...layout.paths,deep]},['A'],deep));
  assert.deepEqual(relocateMany(cards,layout,['A'],'').cards,cards);
});
const cards = [
  { id: "a", category: "Reisen" },
  { id: "b", category: "Alltag" },
  { id: "c", category: "Alltag::Begrüßung" },
  { id: "d", category: "Alltag::Begrüßung" },
];

const vocabulary = [
  {id:'root',lang:'zh',category:'Alltag',word:'水',meaning:'Wasser',pinyin:'shuǐ'},
  {id:'child',lang:'zh',category:'Alltag::Essen',word:'茶',meaning:'Tee',pinyin:'chá'},
  {id:'deep',lang:'zh',category:'Alltag::Essen::Obst',word:'苹果',meaning:'Apfel'},
  {id:'other',lang:'zh',category:'Alltagsfragen',word:'你好',meaning:'Hallo'},
];
test('category vocabulary includes descendants with explicit direct-only scope and search',()=>{
  assert.deepEqual(categoryVocabulary(vocabulary,'Alltag').map(c=>c.id),['root','child','deep']);
  assert.deepEqual(categoryVocabulary(vocabulary,'Alltag',{includeChildren:false}).map(c=>c.id),['root']);
  assert.deepEqual(categoryVocabulary(vocabulary,'Alltag',{query:'cha'}).map(c=>c.id),['child']);
  assert.deepEqual(categoryVocabulary(vocabulary,'Alltag',{query:'Obst'}).map(c=>c.id),['deep']);
  assert.equal(categoryVocabulary(vocabulary,'Leer').length,0);
});
test('collection tree renders only categories, with separate expand and vocabulary controls',()=>{
  const ui=createCollection({cards:vocabulary,events:[],state:{},search:'Tee',progress:{},languageName:()=> 'Chinesisch'});
  const html=ui.render();
  assert.ok(html.includes('data-toggle="Alltag"'));
  assert.ok(html.includes('data-open-category="Alltag::Essen"'));
  assert.ok(!html.includes('class="category-word"'));
  assert.ok(!html.includes('lang="zh"'));
  assert.ok(!html.includes('data-toggle="Alltag::Essen::Obst"'));
});
test("learned cards with no due date are excluded from due counts", () => {
  const tree = categoryTree(
    [{ id: "x", category: "Test" }],
    [{ id: "r", cardId: "x", rating: "good", at: 1 }],
    {},
    { x: { phase: 7, learned: true, due: null } },
    1000,
  );
  assert.equal(tree[0].total, 1);
  assert.equal(tree[0].fresh, 0);
  assert.equal(tree[0].due, 0);
});
test("alphabetical tree counts all descendants and only never reviewed cards as new", () => {
  const tree = categoryTree(cards, [
    { id: "e1", cardId: "c", rating: "good", at: 1 },
    { id: "e2", cardId: "c", rating: "good", at: 2 },
  ]);
  assert.deepEqual(
    tree.map((n) => n.name),
    ["Alltag", "Reisen"],
  );
  assert.equal(tree[0].total, 3);
  assert.equal(tree[0].fresh, 2);
  assert.equal(tree[0].children[0].fresh, 1);
});
test("empty categories remain visible", () => {
  assert.equal(
    categoryTree([], [], { paths: ["Leer::Unterkategorie"] })[0].children[0]
      .total,
    0,
  );
});
test("rename and moving rewrite descendants without changing card IDs", () => {
  const moved = relocate(cards, {}, "Alltag", "Reisen::Alltag");
  assert.equal(moved.cards[2].category, "Reisen::Alltag::Begrüßung");
  assert.equal(moved.cards[2].id, "c");
  assert.throws(() =>
    relocate(cards, {}, "Alltag", "Alltag::Begrüßung::Alltag"),
  );
  assert.throws(() => relocate(cards, {}, "Alltag", "Reisen"));
});
test("drop before/after reorders siblings, alphabetical reset restores ordering", () => {
  const moved = reorder(cards, {}, "Reisen", "Alltag");
  assert.deepEqual(
    categoryTree(moved.cards, [], moved.state).map((n) => n.name),
    ["Reisen", "Alltag"],
  );
  assert.deepEqual(
    categoryTree(moved.cards, [], { ...moved.state, sort: "alpha" }).map(
      (n) => n.name,
    ),
    ["Alltag", "Reisen"],
  );
});
test("delete keeps cards by default and can explicitly remove cards", () => {
  const keep = removeCategory(cards, {}, "Alltag");
  assert.equal(keep.cards.length, 4);
  assert.equal(keep.cards[2].category, "Ohne Kategorie");
  assert.ok(!categoryPaths(keep.cards, keep.state.paths).includes("Alltag"));
  const deleted = removeCategory(cards, {}, "Alltag", true);
  assert.deepEqual(
    deleted.cards.map((c) => c.id),
    ["a"],
  );
});
test("category rename preserves empty descendants and manual ordering", () => {
  const moved = relocate(
    cards,
    { paths: ["Alltag::Leer"], order: ["Reisen", "Alltag"] },
    "Alltag",
    "Zuhause",
  );
  assert.ok(moved.state.paths.includes("Zuhause::Leer"));
  assert.deepEqual(moved.state.order, ["Reisen", "Zuhause"]);
});
test("invalid empty category segments cannot create a recursive tree", () => {
  assert.deepEqual(categoryPaths([{ category: "::" }]), []);
});
test("removing the fallback category still removes that category while keeping its cards", () => {
  const result = removeCategory(
    [{ id: "a", category: "Ohne Kategorie" }],
    {},
    "Ohne Kategorie",
  );
  assert.equal(result.cards[0].category, "Unsortiert");
});
test("due counts exclude new and future cards but include unresolved again cards", () => {
  const cards = [
    { id: "a", category: "Alltag" },
    { id: "b", category: "Alltag" },
    { id: "c", category: "Alltag" },
    { id: "d", category: "Alltag" },
  ];
  const events = [
    { id: "e1", cardId: "a", rating: "good", at: 1 },
    { id: "e2", cardId: "b", rating: "again", at: 2 },
    { id: "e3", cardId: "c", rating: "good", at: 3 },
  ];
  const tree = categoryTree(
    cards,
    events,
    {},
    { a: { due: 10 }, b: { due: 1000 }, c: { due: 1000 } },
    100,
  );
  assert.equal(tree[0].fresh, 1);
  assert.equal(tree[0].due, 2);
});
