// Tabs for alternatives in the manual (an AUR helper, a distribution…), with
// Ark UI. Each tab's content is a named slot of the same name as its key:
//
//   <Tabs client:visible label="AUR helper" tabs={{ yay: 'yay', paru: 'paru' }}>
//     <div slot="yay">…</div>
//     <div slot="paru">…</div>
//   </Tabs>
//
// Rendered on the server, so without JavaScript the first tab still shows.

import { Tabs as ArkTabs } from '@ark-ui/solid/tabs';
import { For } from 'solid-js';

import type { Component, JSX } from 'solid-js';

export interface TabsProps {
  /** What the tabs choose between, for screen readers. */
  label: string;
  /** Each tab's key (its slot's name) and label, in order. */
  tabs: Record<string, string>;
  /** The slots, by key. */
  [slot: string]: unknown;
}

const Tabs: Component<TabsProps> = (props) => {
  const keys = (): string[] => Object.keys(props.tabs);
  return (
    // One box: the tabs are its header strip, the chosen panel its body.
    <ArkTabs.Root
      defaultValue={keys()[0] ?? ''}
      class={'tabs my-6 border border-border rounded-xl bg-bg-card overflow-hidden'}
    >
      <ArkTabs.List
        aria-label={props.label}
        class={'px-2 pt-1.5 border-b border-border bg-bg-app flex gap-1'}
      >
        <For each={keys()}>
          {(key) => (
            <ArkTabs.Trigger
              value={key}
              class={
                'text-sm text-text-muted font-medium px-3 py-2 outline-none pressable border-transparent border-b-2 rounded-t-md data-[selected]:(text-text border-focus) hover:text-text focus-visible:bg-bg-hover'
              }
            >
              {props.tabs[key]}
            </ArkTabs.Trigger>
          )}
        </For>
      </ArkTabs.List>
      <For each={keys()}>
        {(key) => (
          <ArkTabs.Content value={key} class={'tabs-panel outline-none'}>
            {props[key] as JSX.Element}
          </ArkTabs.Content>
        )}
      </For>
    </ArkTabs.Root>
  );
};

export default Tabs;
