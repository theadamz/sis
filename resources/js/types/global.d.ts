import '@inertiajs/core';
import type { route as routeFn } from 'ziggy-js';
import { SharedData } from '.';

declare global {
    const route: typeof routeFn;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedData;
        flashDataType: {
            toast?: { variant: string; title: string; message: string };
            data?: any;
        };
        errorValueType: string[];
        layoutProps: {
            title: string;
            showSidebar: boolean;
        };
        namedLayoutProps: {
            app: { title: string; theme: 'light' | 'dark' };
            content: { padding: string; maxWidth: string };
        };
    }

    export interface PageFlashData {
        toast?: { variant: string; title: string; message: string };
        data?: any;
        [key: string]: unknown;
    }
}

declare module '@inertiajs/react' {
    export function usePage(): Page<SharedPageProps>;
}
