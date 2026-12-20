'use client'

import { useTheme } from 'next-themes'
import { Icon } from '@/components/m3/icon'
import { Menu } from '@/components/m3/menu'
import { usePalette, type Palette } from '@/lib/store'

const PALETTES: { name: Palette; label: string; swatch: string }[] = [
  { name: 'teal', label: 'Teal', swatch: '#00838f' },
  { name: 'violet', label: 'Violet', swatch: '#7c4dff' },
  { name: 'blue', label: 'Blue', swatch: '#2a6bf2' },
  { name: 'coral', label: 'Coral', swatch: '#e8543a' }
]

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [palette, setPalette] = usePalette()
  return (
    <div className="flex">
      <Menu
        label="Color"
        items={PALETTES.map(({ name, label, swatch }) => ({
          label,
          checked: name === palette,
          leading: <span aria-hidden className="shape-cookie-9 size-6" style={{ backgroundColor: swatch }} />,
          onSelect: () => setPalette(name)
        }))}
        trigger={(props) => (
          <button type="button" aria-label="Change color" data-tip="Change color" className="icon-btn state" {...props}>
            <Icon name="palette" />
          </button>
        )}
      />
      <button
        type="button"
        aria-label="Toggle dark theme"
        data-tip="Toggle dark theme"
        data-tip-side="end"
        onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        className="icon-btn state"
      >
        {/* The `dark` class picks the icon, which avoids a hydration mismatch. */}
        <Icon name="dark_mode" className="dark:hidden" />
        <Icon name="light_mode" className="hidden dark:block" />
      </button>
    </div>
  )
}
