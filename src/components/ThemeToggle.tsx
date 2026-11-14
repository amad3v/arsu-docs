// The header's theme menu: Light, Dark or System, as in the app. The choice
// is kept in localStorage; the base layout's inline script paints it before
// the first frame of every page, and this island follows it afterwards.

import { Menu } from '@ark-ui/solid/menu';
import { createSignal, For, onCleanup, onMount } from 'solid-js';
import { Portal } from 'solid-js/web';

import type { Component } from 'solid-js';

const THEMES = ['light', 'dark', 'system'] as const;
type Theme = (typeof THEMES)[number];

const STORAGE_KEY = 'theme';

const ICONS: Record<Theme, string> = {
  light: 'i-ph-sun',
  dark: 'i-ph-moon',
  system: 'i-ph-desktop',
};

function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value);
}

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isTheme(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

function saveTheme(theme: Theme): void {
  try {
    if (theme === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage blocked (a private window): the choice lasts for this page.
  }
}

const darkQuery = (): MediaQueryList => matchMedia('(prefers-color-scheme: dark)');

/** Paints `theme`, crossfading the page where the browser can. */
function paint(theme: Theme, animate: boolean): void {
  const dark = theme === 'dark' || (theme === 'system' && darkQuery().matches);
  const apply = (): void => {
    document.documentElement.classList.toggle('dark', dark);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate && !reduced && 'startViewTransition' in document) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

export interface ThemeToggleProps {
  /** The button's accessible name, e.g. "Theme". */
  label: string;
  /** Each theme's name in the page's language. */
  names: Record<Theme, string>;
}

const ThemeToggle: Component<ThemeToggleProps> = (props) => {
  // 'system' until mounted: the server can't know the visitor's choice, and
  // the icon must match what the server rendered.
  const [theme, setTheme] = createSignal<Theme>('system');

  onMount(() => {
    setTheme(readTheme());
    const query = darkQuery();
    const follow = (): void => {
      if (theme() === 'system') paint('system', true);
    };
    query.addEventListener('change', follow);
    onCleanup(() => {
      query.removeEventListener('change', follow);
    });
  });

  const choose = (value: string): void => {
    if (!isTheme(value)) return;
    setTheme(value);
    saveTheme(value);
    paint(value, true);
  };

  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }}>
      <Menu.Trigger class={'icon-btn'} aria-label={props.label} title={props.label}>
        <i class={`${ICONS[theme()]} size-5`} aria-hidden={'true'} />
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content class={'menu-content min-w-40'}>
            <Menu.RadioItemGroup
              value={theme()}
              onValueChange={(details) => {
                choose(details.value);
              }}
            >
              <Menu.ItemGroupLabel class={'menu-group-label'}>{props.label}</Menu.ItemGroupLabel>
              <For each={THEMES}>
                {(value) => (
                  <Menu.RadioItem value={value} class={'menu-item cursor-pointer'}>
                    <i class={`${ICONS[value]} text-text-muted size-4`} aria-hidden={'true'} />
                    <Menu.ItemText class={'flex-1'}>{props.names[value]}</Menu.ItemText>
                    <Menu.ItemIndicator class={'flex'}>
                      <i class={'i-ph-check size-4'} aria-hidden={'true'} />
                    </Menu.ItemIndicator>
                  </Menu.RadioItem>
                )}
              </For>
            </Menu.RadioItemGroup>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

export default ThemeToggle;
