import { Site, SubUnit } from '../../types';

/**
 * Sub-Unit Lookup Utilities
 * Used for billing, compliance, and bulk imports to resolve
 * sub-unit names or unit codes to their parent sites.
 */

const isSiteActive = (site: Site): boolean =>
    Boolean(site && (site as any).isActive !== false && (site as any).status !== 'Inactive');

const isSubUnitActive = (subUnit: SubUnit): boolean =>
    Boolean(subUnit && (subUnit as any).isActive !== false && (subUnit as any).status !== 'Inactive');

const normalizeLocationInput = (input: string): { full: string; compounded: string | null } => {
    const normalized = String(input || '').toLowerCase().trim();
    if (normalized.includes('::')) {
        const [sitePart, ...rest] = normalized.split('::');
        return { full: normalized, compounded: `${sitePart.trim()}::${rest.join('::').trim()}` };
    }
    const dashMatch = normalized.match(/^(.+?)\s+-\s+(.+)$/);
    if (dashMatch) {
        return { full: normalized, compounded: `${dashMatch[1].trim()}::${dashMatch[2].trim()}` };
    }
    return { full: normalized, compounded: null };
};

// Resolve sub-unit name to parent site (active only, unambiguous — UDF-AUD-147, UDF-AUD-350)
export const findSiteBySubUnitName = (sites: Site[], subUnitName: string): Site | null => {
    const normalized = String(subUnitName || '').toLowerCase().trim();
    if (!normalized) return null;
    let matchedSite: Site | null = null;
    for (const site of sites) {
        if (!isSiteActive(site)) continue;
        if (site.subUnits?.some(u => isSubUnitActive(u) && u.name.toLowerCase().trim() === normalized)) {
            if (matchedSite && matchedSite.id !== site.id) return null; // Ambiguous across sites
            matchedSite = site;
        }
    }
    return matchedSite;
};

// Resolve unit code to parent site (active only, unambiguous — UDF-AUD-147, UDF-AUD-350)
export const findSiteByUnitCode = (sites: Site[], unitCode: string): Site | null => {
    const normalized = String(unitCode || '').toLowerCase().trim();
    if (!normalized) return null;
    let matchedSite: Site | null = null;
    for (const site of sites) {
        if (!isSiteActive(site)) continue;
        if (site.subUnits?.some(u => isSubUnitActive(u) && u.code?.toLowerCase().trim() === normalized)) {
            if (matchedSite && matchedSite.id !== site.id) return null; // Ambiguous across sites
            matchedSite = site;
        }
    }
    return matchedSite;
};

// Find sub-unit by unambiguous name/code or compounded site::subunit (active only — UDF-AUD-147, UDF-AUD-350)
export const findSubUnit = (sites: Site[], identifier: string): { site: Site, subUnit: SubUnit } | null => {
    const { full, compounded } = normalizeLocationInput(identifier);
    if (!full && !compounded) return null;
    const lookup = buildSubUnitLookupMap(sites);
    if (compounded) {
        const exact = lookup.get(compounded);
        if (exact) return exact;
    }
    return lookup.get(full) || null;
};

// Get full lookup map: site::subUnit and unambiguous flat subUnitName/code -> { site, subUnit }
export const buildSubUnitLookupMap = (sites: Site[]): Map<string, { site: Site, subUnit: SubUnit }> => {
    const map = new Map<string, { site: Site, subUnit: SubUnit }>();
    const flatCollisions = new Set<string>();

    const setFlatSafely = (flatKey: string, entry: { site: Site, subUnit: SubUnit }) => {
        if (!flatKey || flatCollisions.has(flatKey)) return;
        const existing = map.get(flatKey);
        if (existing && existing.site.id !== entry.site.id) {
            flatCollisions.add(flatKey);
            map.delete(flatKey);
            return;
        }
        map.set(flatKey, entry);
    };

    for (const site of sites) {
        if (!isSiteActive(site)) continue;
        const siteKey = (site.name || '').toLowerCase().trim();
        for (const subUnit of site.subUnits || []) {
            if (!isSubUnitActive(subUnit)) continue;
            const subKey = subUnit.name.toLowerCase().trim();
            const entry = { site, subUnit };
            setFlatSafely(subKey, entry);
            if (siteKey) {
                map.set(`${siteKey}::${subKey}`, entry);
            }
            if (subUnit.code) {
                const codeKey = subUnit.code.toLowerCase().trim();
                setFlatSafely(codeKey, entry);
                if (siteKey) {
                    map.set(`${siteKey}::${codeKey}`, entry);
                }
            }
        }
    }
    return map;
};

// Bulk resolve: given array of names/codes/site::subunit, return resolved sites
export interface BulkResolveResult {
    input: string;
    site: Site | null;
    subUnit: SubUnit | null;
    resolved: boolean;
}

export const bulkResolveSubUnits = (
    sites: Site[],
    identifiers: string[]
): BulkResolveResult[] => {
    const lookup = buildSubUnitLookupMap(sites);
    return identifiers.map(input => {
        const { full, compounded } = normalizeLocationInput(input);
        const found = (compounded ? lookup.get(compounded) : undefined) || lookup.get(full);
        return {
            input: String(input || ''),
            site: found?.site || null,
            subUnit: found?.subUnit || null,
            resolved: !!found
        };
    });
};

// Get all sub-units as flat array with parent site info (active only — UDF-AUD-147)
export interface FlatSubUnit extends SubUnit {
    parentSiteId: string;
    parentSiteName: string;
}

// Comprehensive location resolver: translates any name/code/site::subunit into site info
export const resolveLocation = (sites: Site[], input: string): { site: Site | null, subUnit: SubUnit | null } => {
    const normalized = String(input || '').toLowerCase().trim();

    // 1. Check Sub-Units and Unit Codes first (they are more specific)
    const subUnitFound = findSubUnit(sites, normalized);
    if (subUnitFound) return subUnitFound;

    // 2. Fallback to Active Main Site Name
    const siteFound = sites.find(s => isSiteActive(s) && s.name.toLowerCase().trim() === normalized);
    if (siteFound) return { site: siteFound, subUnit: null };

    return { site: null, subUnit: null };
};

export const getAllSubUnitsFlat = (sites: Site[]): FlatSubUnit[] => {
    const result: FlatSubUnit[] = [];
    for (const site of sites) {
        if (!isSiteActive(site)) continue;
        for (const subUnit of site.subUnits || []) {
            if (!isSubUnitActive(subUnit)) continue;
            result.push({
                ...subUnit,
                parentSiteId: site.id,
                parentSiteName: site.name
            });
        }
    }
    return result;
};

// Validate bulk import data - check if all active sub-units/codes/sites exist
export const validateBulkImportLocations = (
    sites: Site[],
    locations: string[]
): { valid: string[], invalid: string[] } => {
    const lookup = buildSubUnitLookupMap(sites);
    const siteNames = new Set(sites.filter(isSiteActive).map(s => s.name.toLowerCase().trim()));

    const valid: string[] = [];
    const invalid: string[] = [];

    for (const loc of locations) {
        const { full, compounded } = normalizeLocationInput(loc);
        // Check if it's an active main site name OR a sub-unit name/code/compounded key
        if (siteNames.has(full) || (compounded && lookup.has(compounded)) || lookup.has(full)) {
            valid.push(loc);
        } else {
            invalid.push(loc);
        }
    }

    return { valid, invalid };
};

