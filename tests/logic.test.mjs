// LifeRPG 核心逻辑单元测试 — node --test tests/
// 浏览器环境用轻量 mock, logic/state/data 均为纯 JS 可直接 import
globalThis.localStorage = {
  _m: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
  setItem(k, v) { this._m[k] = String(v); },
  removeItem(k) { delete this._m[k]; },
};
globalThis.window = { addEventListener() {} };

import test from 'node:test';
import assert from 'node:assert/strict';
import { getState, replaceState, saveState, todayKey, dayOffsetKey, SCHEMA_VERSION } from '../www/js/state.js';
import * as logic from '../www/js/logic.js';
import { SYSTEM_TASKS, SHOP_CHESTS } from '../www/js/data.js';

const ui = new Proxy({}, { get: () => () => {} }); // toast/render 等全部 no-op
const fresh = () => replaceState({});

test('xpNeededForLevel: 递增且 Lv1=100', () => {
  assert.equal(logic.xpNeededForLevel(1), 100);
  assert.ok(logic.xpNeededForLevel(5) > logic.xpNeededForLevel(4));
  assert.ok(logic.xpNeededForLevel(10) > logic.xpNeededForLevel(9));
});

test('addXP: 累计 totalXP 并在越过门槛时升级', () => {
  fresh();
  logic.addXP(150);
  let s = getState();
  assert.ok(s.level >= 2, `level should be >=2, got ${s.level}`);
  assert.equal(s.totalXP, 150);
});

test('addGold: gold 与 totalGold 同步增加', () => {
  fresh();
  logic.addGold(30);
  const s = getState();
  assert.equal(s.gold, 30);
  assert.equal(s.totalGold, 30);
});

test('completeTask: 完成计数与 totalCompleted 增加', () => {
  fresh();
  const task = SYSTEM_TASKS.find(t => !t.count) || SYSTEM_TASKS[0];
  logic.completeTask(task.id, ui);
  const s = getState();
  assert.ok(logic.isTaskDoneToday(task.id), 'task should be done today');
  assert.ok(s.totalCompleted >= 1);
});

test('completeTask: 同日重复完成不重复计', () => {
  fresh();
  const task = SYSTEM_TASKS.find(t => !t.count) || SYSTEM_TASKS[0];
  logic.completeTask(task.id, ui);
  const before = getState().totalCompleted;
  logic.completeTask(task.id, ui);
  assert.equal(getState().totalCompleted, before, 'second complete same day must not double count');
});

test('streak: 新的一天连续打卡 +1', () => {
  fresh();
  let s = getState();
  s.streak = 3;
  s.lastActiveDate = dayOffsetKey(-1); // 昨天
  saveState();
  logic.checkDailyStreak();
  logic.recordDailyCheckin();
  assert.equal(getState().streak, 4);
});

test('streak: 断签多天归零后重计, 并标记 streakAfterBreak', () => {
  fresh();
  let s = getState();
  s.streak = 9;
  s.lastActiveDate = dayOffsetKey(-3);
  saveState();
  logic.checkDailyStreak();
  assert.equal(getState().streak, 0);
  assert.equal(getState().streakAfterBreak, true);
  logic.recordDailyCheckin();
  assert.equal(getState().streak, 1);
});

test('streak: 护盾消耗且不丢连击', () => {
  fresh();
  let s = getState();
  s.streak = 5;
  s.shieldCount = 1;
  s.lastActiveDate = dayOffsetKey(-2); // 缺一天, 有盾
  saveState();
  logic.checkDailyStreak();
  assert.equal(getState().shieldCount, 0, 'shield consumed');
  assert.equal(getState().streak, 5, 'streak preserved with shield');
  logic.recordDailyCheckin();
  assert.equal(getState().streak, 6);
});

test('matchProfile: 成人任务不出现在儿童档', () => {
  const adultTask = { title: 'x', age: [18, 200] };
  const kidTask = { title: 'y', age: [6, 12] };
  assert.equal(logic.matchProfile(adultTask, { ageBand: 'child' }), false);
  assert.equal(logic.matchProfile(kidTask, { ageBand: 'adult' }), false);
  assert.equal(logic.matchProfile(adultTask, { ageBand: 'adult' }), true);
});

test('openChest: 扣金币并应用奖励', () => {
  fresh();
  const chest = SHOP_CHESTS.find(c => c.cost > 0);
  assert.ok(chest, 'need a purchasable chest');
  let s = getState();
  s.gold = chest.cost + 100;
  s.streak = 10; // 解锁条件兜底
  saveState();
  const goldBefore = getState().gold;
  logic.openChest(chest.id, ui);
  assert.ok(getState().gold < goldBefore, 'gold should be deducted');
});

test('schema: 存档带版本号, replaceState 保留未知未来字段', () => {
  fresh();
  replaceState({ level: 3, someFutureField: 'x' });
  const s = getState();
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.equal(s.someFutureField, 'x');
});
