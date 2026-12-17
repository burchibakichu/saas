export const slugify = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
export const slugOf = (l) => `${l.id}-${slugify(l.name)}`;
