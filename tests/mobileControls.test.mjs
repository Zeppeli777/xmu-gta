import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ZERO_STICK,
  computeJoystick,
  detectTouchDevice,
  formatBusHudHint,
  formatMalaysiaMobilePrompt,
  formatSimingMobilePrompt,
  formatTransitLabel,
  formatXianganMobilePrompt,
} from '../src/mobileInput.ts'

test('detectTouchDevice identifies phones, desktops, and hybrid laptops accurately', () => {
  assert.equal(detectTouchDevice({ coarsePointer: true, finePointer: false, maxTouchPoints: 5 }), true)
  assert.equal(detectTouchDevice({ coarsePointer: true, finePointer: true, maxTouchPoints: 5 }), true)
  assert.equal(detectTouchDevice({ coarsePointer: false, finePointer: true, maxTouchPoints: 0 }), false)
  assert.equal(detectTouchDevice({ coarsePointer: false, anyCoarsePointer: true, finePointer: false }), true)
  // Hybrid touch laptops default to desktop mode until a real touch pointer arrives.
  assert.equal(
    detectTouchDevice({ coarsePointer: false, anyCoarsePointer: true, finePointer: true, maxTouchPoints: 10 }),
    false,
  )
  assert.equal(detectTouchDevice({ coarsePointer: false, finePointer: false, maxTouchPoints: 1 }), true)
  assert.equal(detectTouchDevice({ coarsePointer: false, finePointer: false, hasOntouchstart: true }), true)
  // Empty / Node environment stays desktop.
  assert.equal(detectTouchDevice(), false)
})

test('computeJoystick handles deadzone, cardinals, diagonal clamping, sprint zone, and bad inputs', () => {
  assert.deepEqual(computeJoystick(0, 0, 50), ZERO_STICK)
  assert.deepEqual(computeJoystick(10, 0, 0), ZERO_STICK)
  assert.deepEqual(computeJoystick(NaN, 10, 50), ZERO_STICK)

  // Inside deadzone (norm = 5/50 = 0.10 <= 0.14): zero movement, knob still tracks visually.
  const dz = computeJoystick(5, 0, 50)
  assert.equal(dz.active, true)
  assert.equal(dz.forward, 0)
  assert.equal(dz.side, 0)
  assert.equal(dz.magnitude, 0)
  assert.equal(dz.sprinting, false)
  assert.equal(dz.knobX, 5)

  // Full forward (-Y in screen coords).
  const up = computeJoystick(0, -100, 50)
  assert.ok(Math.abs(up.forward - 1) < 1e-9)
  assert.ok(Math.abs(up.side) < 1e-9)
  assert.equal(up.magnitude, 1)
  assert.equal(up.sprinting, true)
  assert.equal(up.knobX, 0)
  assert.equal(up.knobY, -50)

  // Right (+X) at moderate deflection (below sprint threshold).
  const midRight = computeJoystick(30, 0, 50)
  assert.ok(midRight.side > 0.5 && midRight.side < 0.6)
  assert.equal(midRight.forward, 0)
  assert.equal(midRight.sprinting, false)

  // Diagonal beyond radius clamps magnitude to 1 and knob radius to 50.
  const diag = computeJoystick(60, 60, 50)
  assert.ok(Math.abs(Math.hypot(diag.side, diag.forward) - 1) < 1e-9)
  assert.ok(Math.abs(Math.hypot(diag.knobX, diag.knobY) - 50) < 1e-9)
  assert.ok(diag.forward < 0 && diag.side > 0)
  assert.equal(diag.sprinting, true)

  // Sprint threshold boundary: norm = 0.14 + 0.86 * (1 - 0.14) = 0.8796.
  const justBelow = computeJoystick(0, -50 * 0.87, 50)
  const atThreshold = computeJoystick(0, -50 * 0.89, 50)
  assert.equal(justBelow.sprinting, false)
  assert.equal(atThreshold.sprinting, true)
})

const DESKTOP_TOKENS = /WASD|Shift|ESC|空格|滚轮|右键|点击转视角|· M\b/i

test('formatXianganMobilePrompt replaces desktop key hints across all states', () => {
  const base = {
    busRiding: false,
    busDoorsOpen: false,
    openBusCode: null,
    caseOnGround: false,
    caseDistance: 0,
    ride: false,
    exchangeCommitted: false,
    exchanging: false,
    status: 0,
    nearBike: false,
    bikeDistance: 20,
    bikeBlocker: null,
    volunteerName: null,
    atDesk: false,
    waitingForLuggage: false,
    hasHelper: false,
    z: 0,
    canChat: false,
  }
  const cases = [
    [base, '左摇杆移动'],
    [{ ...base, busRiding: true, busDoorsOpen: false }, '下车铃'],
    [{ ...base, busRiding: true, busDoorsOpen: true }, '已到站'],
    [{ ...base, openBusCode: 'XA 101' }, 'XA 101'],
    [{ ...base, caseOnGround: true, caseDistance: 12 }, '12 m'],
    [{ ...base, caseOnGround: true, ride: true }, '下车'],
    [{ ...base, exchangeCommitted: true }, '正在收手'],
    [{ ...base, exchanging: true }, '取消'],
    [{ ...base, status: 3 }, '自由探索'],
    [{ ...base, volunteerName: '阿芷' }, '阿芷'],
    [{ ...base, ride: true }, '骑行转向'],
    [{ ...base, atDesk: true, waitingForLuggage: true, hasHelper: false }, '先带上行李'],
    [{ ...base, atDesk: true, waitingForLuggage: true, hasHelper: true }, '同伴走近'],
    [{ ...base, atDesk: true, hasHelper: false }, '办理报到'],
    [{ ...base, atDesk: true, hasHelper: true }, '接回行李'],
    [{ ...base, nearBike: true }, '凤凰自行车'],
    [{ ...base, nearBike: true, bikeBlocker: '请绕到自行车旁' }, '请绕到自行车旁'],
    [{ ...base, status: 2, z: -20, bikeDistance: 14 }, '14 m'],
    [{ ...base, status: 2, z: -100 }, '返回红棚'],
    [{ ...base, canChat: true }, '打招呼'],
  ]
  for (const [state, expected] of cases) {
    const text = formatXianganMobilePrompt(state)
    assert.ok(text.includes(expected), `expected "${expected}" in "${text}"`)
    assert.doesNotMatch(text, DESKTOP_TOKENS)
  }
})

test('Siming, Malaysia, bus HUD, and transit formatters keep desktop intact and mobile clean', () => {
  assert.doesNotMatch(formatSimingMobilePrompt(false), DESKTOP_TOKENS)
  assert.match(formatSimingMobilePrompt(true, 123.6), /124 m/)
  assert.doesNotMatch(formatSimingMobilePrompt(true, 123.6), DESKTOP_TOKENS)
  assert.doesNotMatch(formatMalaysiaMobilePrompt(), DESKTOP_TOKENS)

  assert.equal(formatBusHudHint({ mode: 'riding', doorsOpen: true, camMode: 'interior' }, false), 'E / F 下车　·　V 视角(车内)')
  assert.equal(formatBusHudHint({ mode: 'riding', doorsOpen: false, camMode: 'exterior' }, false), 'E 下车铃　·　V 视角(车外)　·　拖动环视')
  assert.equal(formatBusHudHint({ mode: 'waiting', doorsOpen: true }, false), 'E / F 上车入座')
  assert.equal(formatBusHudHint({ mode: 'waiting', doorsOpen: false }, false), '已在站台候车 · 招手即停')

  for (const state of [
    { mode: 'riding', doorsOpen: true, camMode: 'interior' },
    { mode: 'riding', doorsOpen: false, camMode: 'exterior' },
    { mode: 'waiting', doorsOpen: true },
    { mode: 'waiting', doorsOpen: false },
  ]) {
    assert.doesNotMatch(formatBusHudHint(state, true), /\b[EFV]\b|WASD|Shift/)
  }

  assert.equal(formatTransitLabel('东门校巴站', false), '东门校巴站 · M')
  assert.equal(formatTransitLabel('', false), '跨校区 · M')
  assert.equal(formatTransitLabel('东门校巴站', true), '东门校巴站')
  assert.equal(formatTransitLabel('', true), '跨校区')
})
