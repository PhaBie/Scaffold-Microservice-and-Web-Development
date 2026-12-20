export type Resource = {
  id: string;
  code: string;
  name: string;
  price: number;
  isActive: boolean;
};

function isResource(value: unknown): value is Resource {
  if (typeof value !== 'object' || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.code === 'string' &&
    typeof row.name === 'string' &&
    typeof row.price === 'number' &&
    typeof row.isActive === 'boolean'
  );
}

export function isResourceList(value: unknown): value is Resource[] {
  return Array.isArray(value) && value.every(isResource);
}
