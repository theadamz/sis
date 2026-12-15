import { compareItems, rankItem } from '@tanstack/match-sorter-utils';
import { FilterFn, SortingFn, sortingFns } from '@tanstack/react-table';
import { type ClassValue, clsx } from 'clsx';
import { fromBlob, ImageFormat } from 'image-resize-compress';
import { DateTime } from 'luxon';
import { toast } from 'sonner';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
    // Rank the item
    const itemRank = rankItem(row.getValue(columnId), value);

    // Store the itemRank info
    addMeta({
        itemRank,
    });

    // Return if the item should be filtered in/out
    return itemRank.passed;
};

export const fuzzySort: SortingFn<any> = (rowA, rowB, columnId) => {
    let dir = 0;

    // Only sort by rank if the column has ranking information
    if (rowA.columnFiltersMeta[columnId]) {
        dir = compareItems(rowA.columnFiltersMeta[columnId]?.itemRank, rowB.columnFiltersMeta[columnId]?.itemRank);
    }

    // Provide an alphanumeric fallback for when the item ranks are equal
    return dir === 0 ? sortingFns.alphanumeric(rowA, rowB, columnId) : dir;
};

export const sortHandler = (direction: boolean | 'asc' | 'desc'): boolean | undefined => {
    if (direction === 'desc') return undefined;
    if (direction === false) return false;
    if (direction === 'asc') return true;
};

export const generateRandomNumber = (digit: number = 6) => {
    const start: number = Number('1'.padEnd(digit - 1, '0'));
    const end: number = Number('9'.padEnd(digit - 1, '0'));
    return Math.floor(start + Math.random() * end);
};

export const generateRandomId = (): string => {
    const milisecond = new Date().getMilliseconds();
    return `${DateTime.now().toFormat('yyyyMMddHHmmss')}${milisecond.toString()}`;
};

export const capitalizeFirstLetter = (text: string) => {
    if (text.trim() === '') return '';
    return text[0].toUpperCase() + text.slice(1);
};

export function showToast(type: 'success' | 'error' | 'warning' | 'info', message: string, description?: string) {
    toast[type](message, { description });
}

export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
};

export const convertImageToFormat = async (
    file: File,
    quality: number = 80,
    maxWidthOrHeight: number = 1920,
    format: ImageFormat = 'webp',
    useWorker: boolean = true,
): Promise<File> => {
    const blob = await fromBlob(file, {
        quality: quality,
        maxWidthOrHeight: maxWidthOrHeight,
        format: format,
        worker: useWorker,
    });

    const extMap: Record<'png' | 'jpeg' | 'webp', string> = {
        png: 'png',
        jpeg: 'jpg',
        webp: 'webp',
    };

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const fileName = `${baseName}.${extMap[format]}`;

    return new File([blob], fileName, {
        type: blob.type || `image/${format}`,
        lastModified: Date.now(),
    });
};
