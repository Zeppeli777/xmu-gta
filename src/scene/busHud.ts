import { NANQIANG_ROUTE, estimateEtaSeconds, type BusState, type StopRuntime } from './busRoute'
import { formatBusHudHint, isTouchUiActive } from '../mobileInput'

export type BusHudView = {
  ridingBus: BusState | null
  waitingStop: StopRuntime | null
  waitingBus: BusState | null
  camMode: 'exterior' | 'interior'
  requestedStopId: string | null
  hidden: boolean
}

export function createBusHud() {
  const host = document.createElement('div')
  host.className = 'xmu-bus-hud'
  host.style.cssText =
    'position:fixed;top:12.5%;right:3%;width:276px;max-width:calc(100vw - 24px);' +
    'background:rgba(12,31,42,0.86);backdrop-filter:blur(10px);color:#f4f7f8;' +
    'border:1px solid rgba(255,206,103,0.34);border-radius:10px;padding:11px 13px;' +
    'font:13px/1.45 system-ui,-apple-system,"PingFang SC",sans-serif;' +
    'box-shadow:0 8px 24px rgba(0,0,0,0.32);pointer-events:none;z-index:5;display:none'

  const header = document.createElement('div')
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px'

  const badge = document.createElement('span')
  badge.style.cssText =
    'background:#087c80;color:#fff;font-weight:700;font-size:12px;padding:2px 8px;border-radius:999px;letter-spacing:.5px'
  badge.textContent = '南强1线'

  const title = document.createElement('span')
  title.style.cssText = 'font-weight:700;font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'

  const chip = document.createElement('span')
  chip.style.cssText = 'font-size:11px;color:#ffd782;font-weight:600;white-space:nowrap'

  header.append(badge, title, chip)

  const sub = document.createElement('div')
  sub.style.cssText = 'font-size:12px;color:#cde0e6;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'

  const strip = document.createElement('div')
  strip.style.cssText = 'display:flex;align-items:center;gap:4px;margin-bottom:8px;padding:4px 0'

  const dots = NANQIANG_ROUTE.stops.map((st) => {
    const dot = document.createElement('span')
    dot.title = st.name
    dot.style.cssText = 'flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,0.2);transition:background .2s'
    strip.append(dot)
    return dot
  })

  const hint = document.createElement('div')
  hint.style.cssText = 'font-size:11px;color:#ffd98f;border-top:1px solid rgba(255,255,255,0.12);padding-top:6px'

  host.append(header, sub, strip, hint)
  document.body.append(host)

  let lastKey = ''
  return {
    update(view: BusHudView) {
      if (view.hidden || (!view.ridingBus && !view.waitingStop)) {
        if (lastKey !== 'hide') {
          host.style.display = 'none'
          lastKey = 'hide'
        }
        return
      }
      const { ridingBus, waitingStop, waitingBus, camMode, requestedStopId } = view
      const stopStops = NANQIANG_ROUTE.stops
      if (ridingBus) {
        const nextSt = stopStops[ridingBus.nextStopIndex]
        const activeSt = ridingBus.activeStopIndex >= 0 ? stopStops[ridingBus.activeStopIndex] : null
        const doorsOpen = ridingBus.phase === 'opening' || ridingBus.phase === 'boarding'
        const eta = estimateEtaSeconds(ridingBus, nextSt.s)
        const titleTxt = doorsOpen && activeSt ? `已到站 · ${activeSt.name}` : `下一站 · ${nextSt.shortName}`
        const chipTxt = `${ridingBus.code} · ${ridingBus.passengers}/${ridingBus.capacity}人`
        const speedKmh = Math.round(ridingBus.speed * 3.6)
        const subTxt = doorsOpen
          ? `${ridingBus.ledText} · 车门已开`
          : ridingBus.phase === 'closing'
            ? '车门关闭中，请注意安全'
            : `${speedKmh} km/h · 约 ${eta}s 到${nextSt.shortName}${ridingBus.bellRung ? ' · 🔔 已按铃' : ''}`
        const hintTxt = formatBusHudHint(
          { mode: 'riding', doorsOpen, camMode },
          isTouchUiActive(),
        )
        const key = `ride|${titleTxt}|${chipTxt}|${subTxt}|${hintTxt}|${ridingBus.lastStopIndex}|${ridingBus.nextStopIndex}|${requestedStopId}`
        if (key === lastKey) return
        lastKey = key
        host.style.display = 'block'
        title.textContent = titleTxt
        chip.textContent = chipTxt
        sub.textContent = subTxt
        hint.textContent = hintTxt
        dots.forEach((dot, i) => {
          const isReq = requestedStopId === stopStops[i].id || (ridingBus.bellRung && ridingBus.bellStopIndex === i)
          const isNext = i === ridingBus.nextStopIndex
          const isActive = doorsOpen && i === ridingBus.activeStopIndex
          dot.style.background = isActive
            ? '#52e0b8'
            : isReq
              ? '#ff6b4a'
              : isNext
                ? '#ffce67'
                : i === ridingBus.lastStopIndex
                  ? 'rgba(82,224,184,0.45)'
                  : 'rgba(255,255,255,0.22)'
        })
      } else if (waitingStop) {
        const st = waitingStop.def
        const eta = waitingBus ? estimateEtaSeconds(waitingBus, st.s) : 0
        const hereOpen =
          waitingBus &&
          waitingBus.activeStopIndex >= 0 &&
          stopStops[waitingBus.activeStopIndex].id === st.id &&
          (waitingBus.phase === 'opening' || waitingBus.phase === 'boarding')
        const chipTxt = hereOpen ? '车门已开' : eta <= 6 ? '即将进站' : `${eta}s`
        const subTxt = hereOpen
          ? `${waitingBus!.code} 正在上下客（${waitingBus!.passengers}/${waitingBus!.capacity}）· 候车 ${waitingStop.waitingNpcs} 人`
          : waitingBus
            ? `下一班 ${waitingBus.code} · 距本站约 ${Math.round(
                ((st.s - waitingBus.s + NANQIANG_ROUTE.length) % NANQIANG_ROUTE.length),
              )} m · 候车 ${waitingStop.waitingNpcs} 人`
            : '正在等待发车…'
        const hintTxt = formatBusHudHint(
          { mode: 'waiting', doorsOpen: Boolean(hereOpen) },
          isTouchUiActive(),
        )
        const key = `wait|${st.id}|${chipTxt}|${subTxt}|${hintTxt}`
        if (key === lastKey) return
        lastKey = key
        host.style.display = 'block'
        title.textContent = st.name
        chip.textContent = chipTxt
        sub.textContent = subTxt
        hint.textContent = hintTxt
        const stIdx = stopStops.findIndex((s) => s.id === st.id)
        dots.forEach((dot, i) => {
          const isHere = i === stIdx
          const isBusNext = waitingBus && i === waitingBus.nextStopIndex
          dot.style.background = isHere ? '#52e0b8' : isBusNext ? '#ffce67' : 'rgba(255,255,255,0.2)'
        })
      }
    },
    dispose() {
      host.remove()
    },
  }
}
