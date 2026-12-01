export type EffectivePortalType = 'management' | 'employee' | 'onboarding' | null;

/**
 * Resolves the active portal context using the URL path, VITE_APP_TARGET, and hostname
 * before consulting localStorage so stale cross-subdomain/onboarding hints never
 * hijack login or blank out dashboard state (UDF-AUD-301, UDF-AUD-21).
 */
export const resolveEffectivePortalType = (): EffectivePortalType => {
    const appTarget = String((import.meta as any).env?.VITE_APP_TARGET || '').toLowerCase();

    if (typeof window === 'undefined') {
        if (appTarget === 'admin') return 'management';
        if (appTarget === 'employee') return 'employee';
        return null;
    }

    const path = window.location.pathname.toLowerCase();
    const host = window.location.hostname.toLowerCase();

    // Public onboarding and self-correction routes run in isolated onboarding mode
    if (path.startsWith('/join') || path.startsWith('/correct-details')) {
        return 'onboarding';
    }

    if (appTarget === 'admin' || host.startsWith('admin.')) {
        return 'management';
    }
    if (appTarget === 'employee' || host.startsWith('employee.')) {
        return 'employee';
    }

    if (path.startsWith('/admin')) return 'management';
    if (path.startsWith('/employee')) return 'employee';

    try {
        const stored = localStorage.getItem('portalType');
        // Never allow a leftover 'onboarding' flag to block non-onboarding routes
        if (stored === 'management' || stored === 'employee') {
            return stored;
        }
    } catch {
        // Ignore storage access errors in restricted contexts
    }

    return null;
};
