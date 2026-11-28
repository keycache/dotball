import { layoutLabels, type LabelRequest } from './labelLayout'

const label = (id: string, x: number, y: number, priority = 0, required = false): LabelRequest => ({
  id,
  anchorX: x,
  anchorY: y,
  width: 40,
  height: 14,
  priority,
  required,
})

describe('layoutLabels', () => {
  it('places an isolated label above its dot', () => {
    const [placed] = layoutLabels([label('a', 100, 100)], [{ x: 100, y: 100, radius: 6 }], 6)
    expect(placed.y).toBeLessThan(100)
  })

  it('never lets placed labels overlap and hides the lowest priority ones when crowded', () => {
    const requests = Array.from({ length: 8 }, (_, i) => label(`p${i}`, 100 + i, 100, 10 - i))
    const dots = requests.map((r) => ({ x: r.anchorX, y: r.anchorY, radius: 6 }))
    const placed = layoutLabels(requests, dots, 6)

    expect(placed.length).toBeLessThan(requests.length)
    expect(placed[0].id).toBe('p0')
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const b = placed[j]
        const overlap = a.x < b.x + 40 && b.x < a.x + 40 && a.y < b.y + 14 && b.y < a.y + 14
        expect(overlap).toBe(false)
      }
    }
  })

  it('always draws required labels, even when every position collides', () => {
    const blockers = Array.from({ length: 6 }, (_, i) => label(`b${i}`, 100 + i, 100, 10))
    const required = label('ball-carrier', 103, 100, -1, true)
    const all = [...blockers, required]
    const dots = all.map((r) => ({ x: r.anchorX, y: r.anchorY, radius: 6 }))
    expect(layoutLabels(all, dots, 6).some((p) => p.id === 'ball-carrier')).toBe(true)
  })
})
