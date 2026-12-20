import {learningCategoryOrder} from '../public/category-learning.js';
import {mergeHiddenDirections,isDirectionHidden} from '../public/hidden-vocabulary.js';
import {eventDirection} from '../public/directions.js';
import mysql from "mysql2/promise";
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { normalizeState, equal } from "../public/state.js";
import { defaults } from "../public/data.js";
const json = (value) => (typeof value === "string" ? JSON.parse(value) : value);
const hash = (value) => createHash("sha256").update(value).digest("hex");
export function createPool(env = process.env) {
  if (!env.DB_PASSWORD)
    throw Error(
      "Datenbank-Konfiguration fehlt. Zuerst npm run setup:local ausführen.",
    );
  const options = {
    host:
      env.DB_HOST === "localhost" ? "127.0.0.1" : env.DB_HOST || "127.0.0.1",
    port: Number(env.DB_PORT) || 3306,
    user: env.DB_USER,
    database: env.DB_NAME,
    password: env.DB_PASSWORD,
    charset: "utf8mb4",
    connectionLimit: 5,
    supportBigNumbers: true,
    bigNumberStrings: false,
    timezone: "Z",
    multipleStatements: false,
  };
  if (env.DB_SOCKET_PATH) options.socketPath = env.DB_SOCKET_PATH;
  if (env.DB_SSL === "true") options.ssl = { rejectUnauthorized: true };
  return mysql.createPool(options);
}
export async function migrate(pool) {
  const conn = await pool.getConnection();
  try {
    const [[lock]] = await conn.query(
      "SELECT GET_LOCK('sprach-hero-migrations',30) AS acquired",
    );
    if (lock.acquired !== 1) throw Error("Migration wird bereits ausgeführt.");
    await conn.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(100) PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at BIGINT UNSIGNED NOT NULL) ENGINE=InnoDB",
    );
    const dir = new URL("./migrations/", import.meta.url);
    for (const file of (await readdir(dir))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      const raw = (await readFile(new URL(file, dir), "utf8")).replace(
        /^\uFEFF/,
        "",
      );
      const sql = raw.replace(/\r\n?/g, "\n");
      const checksum = hash(sql);
      const [[existing]] = await conn.execute(
        "SELECT checksum FROM schema_migrations WHERE version=?",
        [file],
      );
      if (existing) {
        if (existing.checksum !== checksum) {
          if (existing.checksum !== hash(raw))
            throw Error("Bereits angewandte Migration wurde geaendert.");
          await conn.execute(
            "UPDATE schema_migrations SET checksum=? WHERE version=?",
            [checksum, file],
          );
        }
        continue;
      }
      // Migration files contain plain SQL statements, no dynamic data or stored procedures.
      for (const statement of sql
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean))
        await conn.query(statement);
      await conn.execute(
        "INSERT INTO schema_migrations(version,checksum,applied_at) VALUES(?,?,?)",
        [file, checksum, Date.now()],
      );
    }
  } finally {
    await conn
      .query("SELECT RELEASE_LOCK('sprach-hero-migrations')")
      .catch(() => {});
    conn.release();
  }
}
function categoryRows(state) {
  const rows = new Map();
  for (const lang of ["zh", "en"]) {
    const explicit = state.categoryState[lang]?.paths || [];
    for (const path of [
      ...explicit,
      ...state.cards.filter((c) => c.lang === lang).map((c) => c.category),
    ]) {
      const parts = path.split("::");
      for (let i = 1; i <= parts.length; i++) {
        const full = parts.slice(0, i).join("::"),
          id = hash(`${lang}\0${full}`);
        if (!rows.has(id))
          rows.set(id, {
            id,
            language: lang,
            parent:
              i > 1
                ? hash(`${lang}\0${parts.slice(0, i - 1).join("::")}`)
                : null,
            name: parts[i - 1],
            path: full,
            explicit: explicit.includes(full),
            position:
              explicit.indexOf(full) < 0 ? 100000 : explicit.indexOf(full),
          });
      }
    }
  }
  return [...rows.values()].sort(
    (a, b) =>
      a.path.split("::").length - b.path.split("::").length ||
      a.id.localeCompare(b.id),
  );
}
async function readLocked(conn, userId) {
  const [[head]] = await conn.execute(
    "SELECT * FROM sync_heads WHERE user_id=? FOR UPDATE",
    [userId],
  );
  if (!head) throw Error("Lernkonto fehlt.");
  const [cards] = await conn.execute(
    "SELECT c.*,k.path AS category FROM cards c JOIN categories k ON k.user_id=c.user_id AND k.id=c.category_id WHERE c.user_id=? AND c.deleted_at IS NULL",
    [userId],
  );
  // Sorting wide image rows in MySQL can exceed its filesort buffer.
  cards.sort((a,b)=>a.position-b.position || (a.id<b.id?-1:a.id>b.id?1:0));
  const [events] = await conn.execute(
    "SELECT id,card_id AS cardId,rating,reviewed_at AS at,schedule_version AS scheduleVersion,direction FROM review_events WHERE user_id=? AND deleted_at IS NULL ORDER BY reviewed_at,id",
    [userId],
  );
  const [retractions] = await conn.execute(
    "SELECT event_id FROM review_retractions WHERE user_id=? ORDER BY event_id",
    [userId],
  );
  const [layouts] = await conn.execute(
    "SELECT * FROM category_layouts WHERE user_id=? AND deleted_at IS NULL",
    [userId],
  );
  const [categories] = await conn.execute(
    "SELECT language,path FROM categories WHERE user_id=? AND explicit_category=1 AND deleted_at IS NULL ORDER BY position,id",
    [userId],
  );
  const categoryState = {};
  const [imports] = await conn.execute(
    "SELECT payload,imported_at,id FROM import_runs WHERE user_id=?",
    [userId],
  );
  imports.sort((a,b)=>a.imported_at-b.imported_at || (a.id<b.id?-1:a.id>b.id?1:0));
  const [studyViews] = await conn.execute("SELECT v.id,v.card_id AS cardId,v.direction,v.viewed_at AS at FROM study_views v JOIN cards c ON c.user_id=v.user_id AND c.id=v.card_id WHERE v.user_id=? AND c.deleted_at IS NULL ORDER BY v.viewed_at,v.id", [userId]);
  const [resetRows] = await conn.execute("SELECT payload,reset_at,id FROM reset_actions WHERE user_id=?", [userId]);
  resetRows.sort((a,b)=>a.reset_at-b.reset_at || (a.id<b.id?-1:a.id>b.id?1:0));
  for (const layout of layouts)
    categoryState[layout.language] = {
      paths: categories
        .filter((c) => c.language === layout.language)
        .map((c) => c.path),
      order: json(layout.order_paths),
      activePaths: json(layout.active_paths) || [],
      ...(layout.learning_order?{learningOrder:json(layout.learning_order)}:{}),
      sort: layout.sort_mode,
      updatedAt: Number(layout.client_updated_at),
    };
  return {
    revision: Number(head.revision),
    generation: head.data_generation || '',
    state: normalizeState({
      version: Number(head.state_version),
      cards: cards.map((c) => ({
        id: c.id,
        lang: c.language,
        category: c.category,
        word: c.word,
        meaning: c.meaning,
        pinyin: c.pinyin,
        example: c.example,
        examplePinyin: c.example_pinyin,
        ...(typeof c.image==='string' ? {image:c.image} : {}),
        favorite: !!c.favorite,
        ...(c.card_kind==='character' ? {kind:'character'} : {}),
        ...(c.hidden_directions ? {hiddenDirections:json(c.hidden_directions)} : {}),
        translation: c.translation,
        ...(c.card_kind==='dialogue' ? {kind:'dialogue',dialogue:json(c.dialogue_data),learningActive:!!c.dialogue_active} : {}),
        ...(c.card_kind==='grammar' ? {kind:'grammar',grammarTopic:c.grammar_topic} : {}),
      })),
      events: events.map(({direction, ...e}) => ({ ...e, at: Number(e.at), ...(direction ? {direction} : {}) })),
      retractedEvents: retractions.map((r) => r.event_id),
      settings: json(head.settings),
      settingsAt: Number(head.settings_updated_at),
      categoryState,
      importRuns: imports.map((r) => json(r.payload)),
      resetActions: resetRows.map(r=>json(r.payload)),
      studyViews: studyViews.map(v=>({...v,at:Number(v.at)})),
    }),
  };
}
export async function getState(pool, userId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await readLocked(conn, userId);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
async function writeLocked(conn, userId, state, previous, revision) {
  const now = Date.now();
  const previousResets = new Map(previous.resetActions.map(a=>[a.id,a]));
  const currentResetIds=new Set(state.resetActions.map(a=>a.id));
  if (previous.resetActions.some(a=>!currentResetIds.has(a.id))) throw Error("Rücksetzungen dürfen nicht entfernt werden.");
  for (const action of state.resetActions) {
    const existing=previousResets.get(action.id);
    if (existing && !equal(existing,action)) throw Error("Vorhandene Rücksetzungen sind unveränderlich.");
    if (!existing) await conn.execute("INSERT INTO reset_actions(user_id,id,payload,reset_at) VALUES(?,?,?,?)",[userId,action.id,JSON.stringify(action),action.at]);
  }
  const previousRuns = new Map(previous.importRuns.map((r) => [r.id, r]));
  for (const run of state.importRuns) {
    if (previousRuns.has(run.id)) {
      if (!equal(previousRuns.get(run.id), run))
        throw Error("Vorhandene Importprotokolle sind unveränderlich.");
    } else
      await conn.execute(
        "INSERT INTO import_runs(user_id,id,payload,imported_at) VALUES(?,?,?,?)",
        [userId, run.id, JSON.stringify(run), run.at],
      );
  }
  const oldCategories = new Map(categoryRows(previous).map((c) => [c.id, c]));
  const categories = categoryRows(state);
  for (const c of categories) {
    if (equal(oldCategories.get(c.id), c)) continue;
    await conn.execute(
      "INSERT INTO categories(user_id,id,language,parent_id,name,path,explicit_category,position,deleted_at,updated_revision) VALUES(?,?,?,?,?,?,?,?,NULL,?) ON DUPLICATE KEY UPDATE parent_id=VALUES(parent_id),name=VALUES(name),path=VALUES(path),explicit_category=VALUES(explicit_category),position=VALUES(position),deleted_at=NULL,updated_revision=VALUES(updated_revision)",
      [
        userId,
        c.id,
        c.language,
        c.parent,
        c.name,
        c.path,
        c.explicit,
        c.position,
        revision,
      ],
    );
  }
  const currentCategories = new Set(categories.map((c) => c.id));
  const oldCards = new Map(
    previous.cards.map((c, i) => [c.id, { ...c, position: i }]),
  );
  for (const [position, c] of state.cards.entries()) {
    if (equal(oldCards.get(c.id), { ...c, position })) continue;
    await conn.execute(
      "INSERT INTO cards(user_id,id,language,category_id,word,meaning,pinyin,example,example_pinyin,image,favorite,translation,position,card_kind,dialogue_data,dialogue_active,grammar_topic,hidden_directions,deleted_at,updated_revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?) ON DUPLICATE KEY UPDATE language=VALUES(language),category_id=VALUES(category_id),word=VALUES(word),meaning=VALUES(meaning),pinyin=VALUES(pinyin),example=VALUES(example),example_pinyin=VALUES(example_pinyin),image=VALUES(image),favorite=VALUES(favorite),translation=VALUES(translation),position=VALUES(position),card_kind=VALUES(card_kind),dialogue_data=VALUES(dialogue_data),dialogue_active=VALUES(dialogue_active),grammar_topic=VALUES(grammar_topic),hidden_directions=VALUES(hidden_directions),deleted_at=NULL,updated_revision=VALUES(updated_revision)",
      [
        userId,
        c.id,
        c.lang,
        hash(`${c.lang}\0${c.category}`),
        c.word,
        c.meaning,
        c.pinyin,
        c.example,
        c.examplePinyin,
        c.image ?? null,
        c.favorite ? 1 : 0,
        c.translation,
        position,
        c.kind || 'vocabulary',
        c.kind==='dialogue' ? JSON.stringify(c.dialogue) : null,
        c.kind==='dialogue' && c.learningActive ? 1 : 0,
        c.kind==='grammar' ? c.grammarTopic : null,
        c.hiddenDirections===undefined ? null : JSON.stringify(c.hiddenDirections),
        revision,
      ],
    );
  }
  const cardIds = new Set(state.cards.map((c) => c.id));
  for (const c of previous.cards)
    if (!cardIds.has(c.id))
      await conn.execute(
        "UPDATE cards SET deleted_at=?,updated_revision=? WHERE user_id=? AND id=?",
        [now, revision, userId, c.id],
      );
  for (const c of oldCategories.values())
    if (!currentCategories.has(c.id))
      await conn.execute(
        "UPDATE categories SET deleted_at=?,updated_revision=? WHERE user_id=? AND id=?",
        [now, revision, userId, c.id],
      );
  if (previous.events.some(e=>!e.direction) && state.settings.legacyDirection !== previous.settings.legacyDirection)
    throw Error("Die Zuordnung alter Bewertungen darf nicht geändert werden. Bitte die App aktualisieren.");
  const previousViews = new Map(previous.studyViews.map(view=>[view.id,view]));
  for (const view of state.studyViews) {
    if (equal(previousViews.get(view.id), view)) continue;
    const [[old]] = await conn.execute("SELECT card_id AS cardId,direction,viewed_at AS at FROM study_views WHERE user_id=? AND id=?",[userId,view.id]);
    if (old && !equal({id:view.id,cardId:old.cardId,direction:old.direction,at:Number(old.at)},view))
      throw Error("Vorhandene Kartenansichten sind unveränderlich.");
    if (!old) await conn.execute("INSERT INTO study_views(user_id,id,card_id,direction,viewed_at) VALUES(?,?,?,?,?)",[userId,view.id,view.cardId,view.direction,view.at]);
  }
  const oldEvents = new Map(previous.events.map((e) => [e.id, e]));
  for (const e of state.events) {
    if (equal(oldEvents.get(e.id), e)) continue;
    if (oldEvents.has(e.id))
      throw Error("Vorhandene Bewertungen sind unveränderlich.");
    const [[historical]] = await conn.execute(
      "SELECT card_id AS cardId,rating,reviewed_at AS at,schedule_version AS scheduleVersion,direction FROM review_events WHERE user_id=? AND id=?",
      [userId, e.id],
    );
    if (
      historical &&
      !equal(
        {
          id: e.id,
          cardId: historical.cardId,
          ...(historical.direction ? {direction:historical.direction} : {}),
          rating: historical.rating,
          at: Number(historical.at),
          ...(Number(historical.scheduleVersion) === 2
            ? { scheduleVersion: 2 }
            : {}),
        },
        e,
      )
    )
      throw Error("Vorhandene Bewertungen sind unveränderlich.");
    await conn.execute(
      "INSERT INTO review_events(user_id,id,card_id,rating,reviewed_at,schedule_version,direction,deleted_at,updated_revision) VALUES(?,?,?,?,?,?,?,NULL,?) ON DUPLICATE KEY UPDATE deleted_at=NULL,updated_revision=VALUES(updated_revision)",
      [
        userId,
        e.id,
        e.cardId,
        e.rating,
        e.at,
        e.scheduleVersion || 1,
        e.direction || null,
        revision,
      ],
    );
  }
  const eventIds = new Set(state.events.map((e) => e.id));
  for (const e of previous.events)
    if (!eventIds.has(e.id))
      await conn.execute(
        "UPDATE review_events SET deleted_at=?,updated_revision=? WHERE user_id=? AND id=?",
        [now, revision, userId, e.id],
      );
  const oldRetractions = new Set(previous.retractedEvents);
  for (const id of state.retractedEvents)
    if (!oldRetractions.has(id))
      await conn.execute(
        "INSERT IGNORE INTO review_retractions(user_id,event_id,updated_revision) VALUES(?,?,?)",
        [userId, id, revision],
      );
  for (const lang of ["zh", "en"]) {
    const layout = state.categoryState[lang];
    if (equal(layout, previous.categoryState[lang])) continue;
    if (!layout) {
      await conn.execute(
        "UPDATE category_layouts SET deleted_at=? WHERE user_id=? AND language=?",
        [now, userId, lang],
      );
      continue;
    }
    await conn.execute(
      "INSERT INTO category_layouts(user_id,language,sort_mode,order_paths,active_paths,learning_order,client_updated_at,deleted_at) VALUES(?,?,?,?,?,?,?,NULL) ON DUPLICATE KEY UPDATE sort_mode=VALUES(sort_mode),order_paths=VALUES(order_paths),active_paths=VALUES(active_paths),learning_order=VALUES(learning_order),client_updated_at=VALUES(client_updated_at),deleted_at=NULL",
      [
        userId,
        lang,
        layout.sort,
        JSON.stringify(layout.order),
        JSON.stringify(layout.activePaths),
        JSON.stringify(layout.learningOrder),
        layout.updatedAt,
      ],
    );
  }
  await conn.execute(
    "UPDATE sync_heads SET revision=?,state_version=1,settings=?,settings_updated_at=?,updated_at=? WHERE user_id=?",
    [revision, JSON.stringify(state.settings), state.settingsAt, now, userId],
  );
}
export async function putState(pool, userId, input, baseRevision, generation = '') {
  const state = normalizeState(input);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const current = await readLocked(conn, userId);
    if (current.generation !== generation) {
      await conn.rollback();
      return {...current,ok:false,resetRequired:true};
    }
    for (const lang of ['zh','en'])
      if (state.categoryState[lang] && input.categoryState?.[lang]?.activePaths === undefined)
        state.categoryState[lang].activePaths=current.state.categoryState[lang]?.activePaths || [];
    // Older clients do not know this field and must not silently clear stars.
    const previousCards = new Map(current.state.cards.map(c=>[c.id,c]));
    for(const lang of ['zh','en'])if(state.categoryState[lang]&&input.categoryState?.[lang]?.learningOrder===undefined)
      state.categoryState[lang].learningOrder=learningCategoryOrder({...state.categoryState[lang],learningOrder:current.state.categoryState[lang]?.learningOrder});
    if(input.settings?.activeGrammarTopics===undefined && current.state.settings.activeGrammarTopics!==undefined)
      state.settings.activeGrammarTopics=current.state.settings.activeGrammarTopics;
    if(input.settings?.grammarTopics===undefined)state.settings.grammarTopics=current.state.settings.grammarTopics;
    if(input.settings?.learningAreas===undefined&&current.state.settings.learningAreas)state.settings.learningAreas=current.state.settings.learningAreas;
    const rawCards = new Map(input.cards.map(c=>[c.id,c]));
    for (const card of state.cards)
      if (rawCards.get(card.id).favorite === undefined && previousCards.has(card.id))
        card.favorite = previousCards.get(card.id).favorite;
    for (const card of state.cards) {
      const previous=previousCards.get(card.id);
      if(previous?.hiddenDirections!==undefined || card.hiddenDirections!==undefined)
        card.hiddenDirections=mergeHiddenDirections(previous?.hiddenDirections,card.hiddenDirections);
      if(rawCards.get(card.id).image === undefined && previous?.image)card.image=previous.image;
      if(rawCards.get(card.id).kind === undefined && previous?.kind === 'character')card.kind='character';
      if(rawCards.get(card.id).kind === undefined && previous?.kind === 'grammar') {
        card.kind='grammar';card.grammarTopic=previous.grammarTopic;
      }
      if(rawCards.get(card.id).kind === undefined && previous?.kind === 'dialogue') {
        card.kind='dialogue';card.dialogue=previous.dialogue;
      }
      if(card.kind==='dialogue' && rawCards.get(card.id).learningActive===undefined)
        card.learningActive=previous?.learningActive===true;
    }
    const runs = new Map(state.importRuns.map((r) => [r.id, r]));
    for (const old of current.state.importRuns)
      if (!runs.has(old.id)) runs.set(old.id, old);
    state.importRuns = [...runs.values()].sort(
      (a, b) => a.at - b.at || a.id.localeCompare(b.id),
    );
    state.importRuns = normalizeState(state).importRuns;
    state.retractedEvents = [
      ...new Set([...current.state.retractedEvents, ...state.retractedEvents]),
    ].sort();
    if (equal(state, current.state)) {
      await conn.commit();
      return { ...current, ok: true };
    }
    if (current.revision !== baseRevision) {
      await conn.rollback();
      return { ...current, ok: false };
    }
    const existingEvents=new Set(current.state.events.map(e=>e.id)),cardsById=new Map(state.cards.map(c=>[c.id,c]));
    for(const event of state.events){
      const direction=eventDirection(event,state),card=cardsById.get(event.cardId);
      if(!existingEvents.has(event.id) && event.rating!=='reset' && isDirectionHidden(card,direction) && event.at>=card.hiddenDirections[direction].at)
        throw Error('Ausgeblendete Lernrichtungen können nicht regulär bewertet werden.');
    }
    await writeLocked(conn, userId, state, current.state, current.revision + 1);
    await conn.commit();
    return { state, revision: current.revision + 1, generation:current.generation, ok: true };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
export async function ensureOwner(pool, username, passwordHash) {
  if (
    !/^[a-zA-Z0-9_.-]{1,64}$/.test(username || "") ||
    !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(passwordHash || "")
  )
    throw Error("Gültiger Bootstrap-Zugang fehlt.");
  let [[user]] = await pool.execute(
    "SELECT id,username FROM users WHERE username=?",
    [username],
  );
  const id = user?.id || randomUUID();
  if (!user)
    await pool.execute(
      "INSERT INTO users(id,username,password_hash,created_at) VALUES(?,?,?,?)",
      [id, username, passwordHash, Date.now()],
    );
  const initial = normalizeState(defaults());
  await pool.execute(
    "INSERT IGNORE INTO sync_heads(user_id,revision,settings,settings_updated_at,updated_at) VALUES(?,0,?,0,?)",
    [id, JSON.stringify(initial.settings), Date.now()],
  );
  const current = await getState(pool, id);
  if (current.revision === 0) await putState(pool, id, initial, 0);
  return { id, username };
}
