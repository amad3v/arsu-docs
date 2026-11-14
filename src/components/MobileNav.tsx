// The phone's menu: a button in the header that slides the manual's contents
// in from the side. Wider screens show the sidebar instead and hide this.

import { Dialog } from '@ark-ui/solid/dialog';
import { For } from 'solid-js';
import { Portal } from 'solid-js/web';

import type { Component } from 'solid-js';

export interface NavLink {
  href: string;
  label: string;
  current: boolean;
}

export interface NavGroup {
  label: string;
  links: NavLink[];
}

export interface MobileNavProps {
  /** Links above the manual's groups: Home, Download. */
  top: NavLink[];
  groups: NavGroup[];
  openLabel: string;
  closeLabel: string;
  title: string;
}

const MobileNav: Component<MobileNavProps> = (props) => (
  <Dialog.Root lazyMount unmountOnExit>
    <Dialog.Trigger class={'icon-btn lg:hidden'} aria-label={props.openLabel}>
      <i class={'i-ph-list size-6'} aria-hidden={'true'} />
    </Dialog.Trigger>
    <Portal>
      <Dialog.Backdrop class={'drawer-backdrop bg-black/40 inset-0 fixed z-50'} />
      <Dialog.Positioner class={'flex inset-0 fixed z-50'}>
        <Dialog.Content
          class={
            'drawer-panel outline-none border-r border-border bg-bg-card flex flex-col h-full w-[min(20rem,85vw)] shadow-xl'
          }
        >
          <div class={'px-4 py-2 border-b border-border flex gap-2 items-center justify-between'}>
            <Dialog.Title class={'text-base font-semibold'}>{props.title}</Dialog.Title>
            <Dialog.CloseTrigger class={'icon-btn'} aria-label={props.closeLabel}>
              <i class={'i-ph-x size-5'} aria-hidden={'true'} />
            </Dialog.CloseTrigger>
          </div>
          <nav class={'px-3 py-4 overscroll-contain flex-1 overflow-y-auto'}>
            <ul class={'mb-4 space-y-0.5'}>
              <For each={props.top}>
                {(link) => (
                  <li>
                    <a
                      href={link.href}
                      class={'nav-link'}
                      aria-current={link.current ? 'page' : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                )}
              </For>
            </ul>
            <For each={props.groups}>
              {(group) => (
                <div class={'mb-4'}>
                  <p class={'menu-group-label px-3'}>{group.label}</p>
                  <ul class={'space-y-0.5'}>
                    <For each={group.links}>
                      {(link) => (
                        <li>
                          <a
                            href={link.href}
                            class={'nav-link'}
                            aria-current={link.current ? 'page' : undefined}
                          >
                            {link.label}
                          </a>
                        </li>
                      )}
                    </For>
                  </ul>
                </div>
              )}
            </For>
          </nav>
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>
);

export default MobileNav;
