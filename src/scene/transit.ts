import { type WebGLRenderer, type Scene, CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import { formatTransitLabel, isTouchUiActive } from '../mobileInput'
export type Campus = 'xiangan' | 'siming' | 'malaysia'
const names = { xiangan: '翔安东门', siming: '思明群贤门', malaysia: '雪邦主校门' }
export function installTransit(
  here: Campus,
  renderer: WebGLRenderer,
  scene: Scene,
  height: (x: number, z: number) => number,
) {
  const hud = document.querySelector('main')!
  const menu = document.createElement('details')
  menu.className = 'transit'
  menu.style.cssText =
    'pointer-events:auto;background:#102637ed;border-radius:7px;color:white;z-index:4'
  const title = document.createElement('summary')
  title.style.cursor = 'pointer'
  menu.append(title)
  for (const name of Object.keys(names) as Campus[]) {
    if (name === here) continue
    const link = document.createElement('a')
    link.style.cssText = 'display:block;color:white;padding:10px 0 3px;text-decoration:none'
    link.href = name === 'xiangan' ? '?' : '?campus=' + name
    const route = here === 'malaysia' || name === 'malaysia' ? '国际航班' : '校巴 · 海岸接驳'
    link.textContent = route + ' → ' + names[name]
    link.onclick = () =>
      here !== 'xiangan' ||
      confirm('即将离开翔安。未保存的进度会丢失，可取消并按 K 保存。继续前往' + names[name] + '？')
    menu.append(link)
  }
  // The tour campuses wrap their presets across the bottom on small screens,
  // so their menu joins the weather button instead of covering the stops.
  const dock = hud.classList.contains('siming') ? hud.querySelector('aside')! : hud
  dock.append(menu)
  let last = ''
  window.addEventListener('keydown', (e) => {
    if (!e.repeat && e.code === 'KeyM' && !e.metaKey && !e.ctrlKey && !e.altKey) menu.open = !menu.open
  })
  // Entire campuses live in different documents. Dispose even if the page
  // enters the back-forward cache. A restored page creates a fresh context.
  window.addEventListener(
    'pagehide',
    () => {
      renderer.setAnimationLoop(null)
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { once: true },
  )
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload()
  })
  // Keep station labels clear of bus shelters and the player's collision volume.
  const sites: Record<Campus, [number, number, number, string][]> = {
    xiangan: [
      [11, 0, 36, '东门校巴站'],
      [267, -363, 24, '一期公寓站'],
    ],
    siming: [
      [-550, 843, 100, '白城海岸渡口'],
      [0, 0, 65, '群贤门校巴站'],
    ],
    malaysia: [[0, 0, 32, '雪邦机场接驳']],
  }
  const signs = sites[here].map(([x, z, r, label]) => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 112
    const c = canvas.getContext('2d')!
    c.fillStyle = '#123947'
    c.fillRect(0, 0, 512, 112)
    c.fillStyle = '#ffd782'
    c.fillRect(0, 0, 12, 112)
    c.font = 'bold 48px sans-serif'
    c.fillText(label, 38, 74)
    c.fillStyle = '#ffffff'
    c.fillText('[M]', 399, 74)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    const sign = new Sprite(new SpriteMaterial({ map, depthWrite: false, toneMapped: false }))
    sign.scale.set(3.66, 0.8, 1)
    sign.position.set(x, height(x, z) + 3.8, z)
    sign.visible = false
    scene.add(sign)
    return { x, z, r, label, sign }
  })
  return (x: number, z: number) => {
    let stop = ''
    for (const s of signs) {
      s.sign.visible = Math.hypot(x - s.x, z - s.z) < s.r
      if (s.sign.visible) stop = s.label
    }
    const label = formatTransitLabel(stop, isTouchUiActive())
    if (label !== last) title.textContent = last = label
  }
}
