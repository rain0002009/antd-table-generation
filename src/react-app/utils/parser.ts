
import { v4 as uuidv4 } from 'uuid';
import { camelCase } from 'lodash-es';

export interface ColumnItem {
    id: string;
    checked: boolean;
    label: string; // The display title
    dataIndex: string; // The field name
    width?: number; // Optional width
    rawSource?: string; // Original text if needed
}

export interface ParseResult {
    items: ColumnItem[];
    headers: string[]; // For Excel mode mapping previews
}

/**
 * Parse Excel/TSV pasted content.
 * Expected format: 3 columns (typically Header, Table, Field).
 */
export function parseExcelStr(input: string, labelIdx = 0, dataIndexIdx = 2): ParseResult {
    const lines = input.trim().split(/\r?\n/).filter(line => line.trim() !== '');

    if (lines.length === 0) return { items: [], headers: [] };

    // Header logic:
    // 1. Separate first line as headers
    const headerLine = lines[0];
    const headers = headerLine.split('\t');

    // Heuristic: If we requested idx 2 but line only has 2 cols (idx 0,1), callback to 1
    if (dataIndexIdx >= headers.length && headers.length === 2) {
        dataIndexIdx = 1;
    }

    // Skip the first row (Header) for data items
    const dataLines = lines.slice(1);

    const items = dataLines.map(line => {
        const cols = line.split('\t');
        const label = cols[labelIdx]?.trim() || '';
        let dataIndex = cols[dataIndexIdx]?.trim() || '';

        // Automatic camelCase conversion
        if (dataIndex) {
            dataIndex = camelCase(dataIndex);
        }

        return {
            id: uuidv4(),
            checked: true,
            label,
            dataIndex,
            rawSource: line
        };
    });

    return { items, headers };
}

/**
 * Re-parse existing items based on their rawSource.
 * Useful when user changes column mapping.
 */
export function reparseFromRaw(items: ColumnItem[], labelIdx: number, dataIndexIdx: number): ColumnItem[] {
    return items.map(item => {
        if (!item.rawSource) return item;

        // Only re-parse if rawSource looks like TSV (tab separated)
        // If it was parsed from TS, rawSource might be the match string. TS parsing is fixed structure.
        if (!item.rawSource.includes('\t')) return item;

        const cols = item.rawSource.split('\t');
        const label = cols[labelIdx]?.trim() || '';
        let dataIndex = cols[dataIndexIdx]?.trim() || '';

        if (dataIndex) {
            dataIndex = camelCase(dataIndex);
        }

        return {
            ...item,
            label: label || item.label, // Fallback to existing if empty
            dataIndex: dataIndex || item.dataIndex
        };
    });
}

/**
 * Parse TypeScript Interface
 */
export function parseTsInterface(input: string): ParseResult {
    const items: ColumnItem[] = [];

    // Group 1: Comment content 
    // Group 2: Property name
    const regex = /\/\*\*([\s\S]*?)\*\/[\s\n]*([a-zA-Z0-9_]+)\??\s*:/g;

    let match;
    while ((match = regex.exec(input)) !== null) {
        const commentBlock = match[1];
        let propertyName = match[2];

        if (propertyName) {
            propertyName = camelCase(propertyName);
        }

        // Clean comment: remove * and whitespace
        const cleanComment = commentBlock
            .replace(/\*/g, '')
            .split('\n')
            .map(s => s.trim())
            .filter(s => s !== '')
            .join(' ');

        items.push({
            id: uuidv4(),
            checked: true,
            label: cleanComment,
            dataIndex: propertyName,
            rawSource: match[0]
        });
    }

    return { items, headers: [] };
}

export function detectAndParse(input: string): ParseResult {
    if (input.includes('interface') || input.includes('export') || input.includes('/**')) {
        const tsResult = parseTsInterface(input);
        if (tsResult.items.length > 0) return tsResult;
    }

    // Default: Label=0, Data=2 (based on Typical 3-column excel)
    return parseExcelStr(input, 0, 2);
}
