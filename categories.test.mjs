import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categoryTree,
  relocate,
  reorder,
  removeCategory,
  categoryPaths,
  categoryLabel,
  makeCategoryPath,
} from "./public/categories.js";
test("category forms compose names and parents without exposing internal separators", () => {
  assert.equal(makeCategoryPath(" Essen ", "Alltag"), "Alltag::Essen");
  assert.equal(categoryLabel("Alltag::Essen"), "Alltag › Essen");
  assert.throws(() => makeCategoryPath("Alltag::Essen"));
  assert.throws(() => makeCategoryPath("a".repeat(81)));
});
const cards = [
  { id: "a", category: "Reisen" },
  { id: "b", category: "Alltag" },
  { id: "c", category: "Alltag::Begrüßung" },
  { id: "d", category: "Alltag::Begrüßung" },
];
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
