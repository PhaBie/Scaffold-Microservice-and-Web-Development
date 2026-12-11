export type Resource = {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
};

export function isResourceList(value: unknown): value is Resource[] {
    if (!Array.isArray(value)) return false;
    const ids = new Set<string>();
    for (const item of value) {
        if (item === null || typeof item !== 'object') return false;
        const row = item as Record<string, unknown>;
        if (typeof row.id !== 'string' || row.id.trim() === '' ||
            typeof row.code !== 'string' || row.code.trim() === '' ||
            typeof row.name !== 'string' || row.name.trim() === '' ||
            typeof row.isActive !== 'boolean' || ids.has(row.id)) return false;
        ids.add(row.id);
    }
    return true;
}
