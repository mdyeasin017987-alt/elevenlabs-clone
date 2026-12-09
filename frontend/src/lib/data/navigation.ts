/**
 * Single source of truth for dashboard navigation.
 * Add a page here (and create its route folder under `src/routes/(app)/`)
 * and it appears in the sidebar, header title and quick links automatically.
 */
import type { Component } from 'svelte';
import { AudioLines, Box, FolderClosed, History, House, Library, Mic, Settings } from '@lucide/svelte';

export interface NavItem {
	readonly title: string;
	readonly href: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	readonly icon: Component<any>;
}

export interface NavGroup {
	readonly label: string;
	readonly items: readonly NavItem[];
}

export const navGroups: readonly NavGroup[] = [
	{
		label: 'Create',
		items: [
			{ title: 'Home', href: '/home', icon: House },
			{ title: 'Text to Speech', href: '/studio', icon: AudioLines },
			{ title: 'Voice Cloning', href: '/cloning', icon: Mic }
		]
	},
	{
		label: 'Library',
		items: [
			{ title: 'Voice Library', href: '/voices', icon: Library },
			{ title: 'Projects', href: '/projects', icon: FolderClosed },
			{ title: 'Models', href: '/models', icon: Box },
			{ title: 'History', href: '/history', icon: History }
		]
	}
];

export const settingsNavItem: NavItem = { title: 'Settings', href: '/settings', icon: Settings };

const allItems: readonly NavItem[] = [...navGroups.flatMap((group) => group.items), settingsNavItem];

export function isActivePath(pathname: string, href: string): boolean {
	return pathname === href || pathname.startsWith(`${href}/`);
}

export function titleForPath(pathname: string): string {
	return allItems.find((item) => isActivePath(pathname, item.href))?.title ?? 'Dohnilabs';
}
