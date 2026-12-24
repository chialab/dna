import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createServer } from 'vite';
import type { BrowserCommand } from 'vitest/node';

/**
 * Render a Svelte component of this folder to HTML, as a server does.
 * @param _ The context of the command.
 * @param name The name of the component.
 * @param props The properties of the component.
 * @returns The HTML of the component.
 */
export const renderSvelte: BrowserCommand<[name: string, props: Record<string, unknown>]> = async (_, name, props) => {
    const server = await createServer({
        configFile: false,
        root: fileURLToPath(new URL('.', import.meta.url)),
        cacheDir: fileURLToPath(new URL('../../../node_modules/.vite-svelte-ssr', import.meta.url)),
        appType: 'custom',
        logLevel: 'error',
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        plugins: [svelte({ configFile: false })],
    });
    try {
        const { render } = await server.ssrLoadModule('svelte/server');
        const { default: Component } = await server.ssrLoadModule(`/${name}.svelte`);

        return render(Component, { props }).body;
    } finally {
        await server.close();
    }
};

declare module 'vitest/browser' {
    interface BrowserCommands {
        renderSvelte: (name: string, props: Record<string, unknown>) => Promise<string>;
    }
}
