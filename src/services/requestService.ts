import log from "@/src/utils/logger";
import { db, functions } from '../firebase/config';
import { collection, doc, onSnapshot, setDoc, query, where, getDocs, limit, orderBy, startAfter, QueryConstraint, QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { LeaveRequest, AccountUpdateRequest, ResignationRequest, DisciplinaryAction, RequestStatus } from '../../types';
import { uploadFile } from './storageService';
import { logSystemAction } from './auditService';

// Collections
const LEAVE_REQ_COL = 'leave_requests';
const ACCOUNT_UPD_COL = 'account_updates';
const RESIGNATION_COL = 'resignations';
const DISCIPLINARY_COL = 'disciplinary_actions';

/**
 * Recursively scans an object or array for File instances, uploads them to Firebase Storage,
 * and replaces them with their download URLs while stripping undefined fields (UDF-AUD-91, UDF-AUD-165).
 */
async function uploadFilesInObject(obj: Record<string, any>, storagePath: string): Promise<Record<string, any>> {
  const processValue = async (val: any, keyPath: string): Promise<any> => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (val instanceof File) {
      const safeName = `${Date.now()}_${val.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const url = await uploadFile(val, `${storagePath}/${keyPath}`, safeName);
      log.log(`[Storage] ✅ Uploaded ${keyPath}: ${val.name}`);
      return url;
    }
    if (Array.isArray(val)) {
      const mapped = await Promise.all(
        val
          .map((item, idx) => (item === undefined ? Promise.resolve(undefined) : processValue(item, `${keyPath}_${idx}`)))
      );
      return mapped.filter(v => v !== undefined);
    }
    if (typeof val === 'object' && !(val instanceof Date)) {
      const cleanObj: Record<string, any> = {};
      for (const [k, v] of Object.entries(val)) {
        if (v === undefined) continue;
        cleanObj[k] = await processValue(v, `${keyPath}_${k}`);
      }
      return cleanObj;
    }
    return val;
  };

  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    result[key] = await processValue(value, key);
  }
  return result;
}


export interface PaginatedRequestResult<T> {
    items: T[];
    lastDoc: QueryDocumentSnapshot<DocumentData> | null;
    hasMore: boolean;
}

const fetchPaginatedCollection = async <T>(
    collectionName: string,
    status: string | undefined,
    allowedSiteIds: string[] | undefined,
    pageSize = 50,
    cursorDoc: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedRequestResult<T>> => {
    if (allowedSiteIds !== undefined && allowedSiteIds.length === 0) {
        return { items: [], lastDoc: null, hasMore: false };
    }

    const baseConstraints: QueryConstraint[] = [];
    if (status && status !== 'ALL') {
        baseConstraints.push(where('status', '==', status));
    }
    if (allowedSiteIds && allowedSiteIds.length > 0 && allowedSiteIds.length <= 30) {
        baseConstraints.push(where('siteId', 'in', allowedSiteIds));
    }

    const filterOverflowSites = (rows: T[]) => {
        if (allowedSiteIds && allowedSiteIds.length > 30) {
            const siteSet = new Set(allowedSiteIds);
            return rows.filter((r: any) => r.siteId && siteSet.has(r.siteId));
        }
        return rows;
    };

    try {
        const orderedConstraints: QueryConstraint[] = [
            ...baseConstraints,
            orderBy('submissionDate', 'desc'),
            ...(cursorDoc ? [startAfter(cursorDoc)] : []),
            limit(pageSize + 1)
        ];
        const snap = await getDocs(query(collection(db, collectionName), ...orderedConstraints));
        const hasMore = snap.docs.length > pageSize;
        const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
        const rawItems = pageDocs.map(d => ({ ...d.data(), id: d.id } as T));
        return {
            items: filterOverflowSites(rawItems),
            lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : cursorDoc,
            hasMore
        };
    } catch (err: any) {
        // Fallback if composite index is still building or missing on older collections
        if (err?.code === 'failed-precondition' || String(err?.message || '').toLowerCase().includes('index')) {
            const fallbackConstraints: QueryConstraint[] = [
                ...baseConstraints,
                ...(cursorDoc ? [startAfter(cursorDoc)] : []),
                limit(pageSize + 1)
            ];
            const snap = await getDocs(query(collection(db, collectionName), ...fallbackConstraints));
            const hasMore = snap.docs.length > pageSize;
            const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
            const rawItems = pageDocs.map(d => ({ ...d.data(), id: d.id } as T));
            return {
                items: filterOverflowSites(rawItems),
                lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : cursorDoc,
                hasMore
            };
        }
        throw err;
    }
};

// Cursor-paginated leave requests fetcher (UDF-AUD-133)
export const fetchLeaveRequestsPage = async (
    status?: string,
    allowedSiteIds?: string[],
    pageSize = 50,
    cursorDoc: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedRequestResult<LeaveRequest>> => {
    return fetchPaginatedCollection<LeaveRequest>(LEAVE_REQ_COL, status, allowedSiteIds, pageSize, cursorDoc);
};

// Fetch leave requests by status (one-time query, capped with limit to prevent unbounded reads) (UDF-AUD-268)
export const fetchLeaveRequestsByStatus = async (status?: string, allowedSiteIds?: string[], limitCount = 200): Promise<LeaveRequest[]> => {
    const res = await fetchLeaveRequestsPage(status, allowedSiteIds, limitCount, null);
    return res.items;
};

// --- Leave Requests (Pending real-time stream scoped by site when restricted) ---
export const subscribeToLeaveRequests = (callback: (reqs: LeaveRequest[]) => void, allowedSiteIds?: string[]) => {
    if (allowedSiteIds !== undefined && allowedSiteIds.length === 0) {
        callback([]);
        return () => {};
    }
    const constraints: QueryConstraint[] = [where('status', '==', 'Pending')];
    if (allowedSiteIds && allowedSiteIds.length > 0 && allowedSiteIds.length <= 30) {
        constraints.push(where('siteId', 'in', allowedSiteIds));
    }
    constraints.push(limit(200));

    return onSnapshot(query(collection(db, LEAVE_REQ_COL), ...constraints), (snap) => {
        let reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as LeaveRequest));
        if (allowedSiteIds && allowedSiteIds.length > 30) {
            const siteSet = new Set(allowedSiteIds);
            reqs = reqs.filter(r => r.siteId && siteSet.has(r.siteId));
        }
        log.log(`Synced ${reqs.length} pending leave requests`);
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to leave requests:", error);
    });
};

const buildEmployeeIdQuery = (collPath: string, employeeId: string | string[]) => {
    const ids = (Array.isArray(employeeId) ? employeeId : [employeeId]).filter(Boolean);
    if (ids.length === 0) {
        return query(collection(db, collPath), where("employeeId", "==", "___dummy_nonexistent_id___"));
    }
    if (ids.length === 1) {
        return query(collection(db, collPath), where("employeeId", "==", ids[0]));
    }
    return query(collection(db, collPath), where("employeeId", "in", ids));
};

export const subscribeToMyLeaveRequests = (employeeId: string | string[], callback: (reqs: LeaveRequest[]) => void) => {
    const q = buildEmployeeIdQuery(LEAVE_REQ_COL, employeeId);
    return onSnapshot(q, (snap) => {
        const reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as LeaveRequest));
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to my leave requests:", error);
    });
};

export const submitLeaveRequest = async (request: LeaveRequest) => {
    const folderId = (request as any).portalId || request.employeeId;
    const safe = await uploadFilesInObject(
        request as unknown as Record<string, any>,
        `employees/${folderId}/requests/leave/${request.id}`
    );
    await setDoc(doc(db, LEAVE_REQ_COL, request.id), safe);
    await logSystemAction('CREATE', 'LEAVES', `Submitted leave request for ${request.employeeName} (${request.employeeId}) [${request.leaveType}: ${request.startDate} to ${request.endDate}]`);
};

export const updateLeaveRequest = async (request: LeaveRequest) => {
    await setDoc(doc(db, LEAVE_REQ_COL, request.id), request, { merge: true });
    const action = request.status === 'Approved' ? 'APPROVAL' : request.status === 'Rejected' ? 'REJECTION' : 'STATUS_CHANGE';
    await logSystemAction(action, 'LEAVES', `Leave request for ${request.employeeName} (${request.employeeId}) updated to ${request.status} (level ${request.currentLevel})`);
};

// Cursor-paginated account update requests fetcher (UDF-AUD-131)
export const fetchAccountUpdateRequestsPage = async (
    status?: string,
    allowedSiteIds?: string[],
    pageSize = 50,
    cursorDoc: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedRequestResult<AccountUpdateRequest>> => {
    return fetchPaginatedCollection<AccountUpdateRequest>(ACCOUNT_UPD_COL, status, allowedSiteIds, pageSize, cursorDoc);
};

// --- Account Update Requests (Pending real-time stream scoped by site when restricted) ---
export const subscribeToAccountUpdates = (callback: (reqs: AccountUpdateRequest[]) => void, allowedSiteIds?: string[]) => {
    if (allowedSiteIds !== undefined && allowedSiteIds.length === 0) {
        callback([]);
        return () => {};
    }
    const constraints: QueryConstraint[] = [where('status', '==', 'Pending')];
    if (allowedSiteIds && allowedSiteIds.length > 0 && allowedSiteIds.length <= 30) {
        constraints.push(where('siteId', 'in', allowedSiteIds));
    }
    constraints.push(limit(200));

    return onSnapshot(query(collection(db, ACCOUNT_UPD_COL), ...constraints), (snap) => {
        let reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as AccountUpdateRequest));
        if (allowedSiteIds && allowedSiteIds.length > 30) {
            const siteSet = new Set(allowedSiteIds);
            reqs = reqs.filter(r => r.siteId && siteSet.has(r.siteId));
        }
        log.log(`Synced ${reqs.length} pending account updates`);
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to account updates:", error);
    });
};

export const subscribeToMyAccountUpdates = (employeeId: string | string[], callback: (reqs: AccountUpdateRequest[]) => void) => {
    const q = buildEmployeeIdQuery(ACCOUNT_UPD_COL, employeeId);
    return onSnapshot(q, (snap) => {
        const reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as AccountUpdateRequest));
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to my account updates:", error);
    });
};

export const submitAccountUpdateRequest = async (request: AccountUpdateRequest) => {
    const folderId = (request as any).portalId || request.employeeId;
    const safe = await uploadFilesInObject(
        request as unknown as Record<string, any>,
        `employees/${folderId}/requests/account_updates/${request.id}`
    );
    await setDoc(doc(db, ACCOUNT_UPD_COL, request.id), safe);
    await logSystemAction('CREATE', 'EMPLOYEES', `Submitted profile update request for ${request.employeeName} (${request.employeeId}): ${request.fieldLabel}`);
};

export const updateAccountUpdateRequest = async (request: AccountUpdateRequest) => {
    await setDoc(doc(db, ACCOUNT_UPD_COL, request.id), request, { merge: true });
    const action = request.status === 'Approved' ? 'APPROVAL' : request.status === 'Rejected' ? 'REJECTION' : 'STATUS_CHANGE';
    await logSystemAction(action, 'EMPLOYEES', `Account update request for ${request.employeeName} (${request.employeeId}) [${request.fieldLabel}] updated to ${request.status}`);
};

// --- Resignation Requests ---
export const subscribeToResignationRequests = (callback: (reqs: ResignationRequest[]) => void) => {
    return onSnapshot(collection(db, RESIGNATION_COL), (snap) => {
        const reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as ResignationRequest));
        log.log(`Synced ${reqs.length} resignations`);
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to resignation requests:", error);
    });
};

export const subscribeToMyResignations = (employeeId: string | string[], callback: (reqs: ResignationRequest[]) => void) => {
    const q = buildEmployeeIdQuery(RESIGNATION_COL, employeeId);
    return onSnapshot(q, (snap) => {
        const reqs = snap.docs.map(d => ({ ...d.data(), id: d.id } as ResignationRequest));
        callback(reqs);
    }, (error) => {
        log.error("Error subscribing to my resignation requests:", error);
    });
};

export const submitResignationRequest = async (request: ResignationRequest) => {
    const folderId = (request as any).portalId || request.employeeId;
    const safe = await uploadFilesInObject(
        request as unknown as Record<string, any>,
        `employees/${folderId}/requests/resignations/${request.id}`
    );
    await setDoc(doc(db, RESIGNATION_COL, request.id), safe);
    await logSystemAction('CREATE', 'EMPLOYEES', `Submitted resignation request for ${request.employeeName} (${request.employeeId}), relieving date: ${request.relievingDate}`);
};

export const updateResignationRequest = async (request: ResignationRequest) => {
    await setDoc(doc(db, RESIGNATION_COL, request.id), request, { merge: true });
    const action = request.status === 'Approved' ? 'APPROVAL' : request.status === 'Rejected' ? 'REJECTION' : 'STATUS_CHANGE';
    await logSystemAction(action, 'EMPLOYEES', `Resignation request for ${request.employeeName} (${request.employeeId}) updated to ${request.status} (relieving: ${request.relievingDate})`);
};

// Auto-relieve employees whose notice period has concluded
export const processDueResignations = async (requests: ResignationRequest[]): Promise<void> => {
    if (!requests || requests.length === 0) return;
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

    const { relieveEmployee } = await import('./employeeService');

    for (const req of requests) {
        if (req.status === 'Approved' && !req.isProcessed && req.relievingDate) {
            const relDateStr = String(req.relievingDate).split('T')[0];
            if (relDateStr <= todayStr) {
                try {
                    await relieveEmployee(req.employeeId, req.relievingDate, 'Resignation');
                    // Avoid client-side setDoc on resignations which fails for non-SuperAdmins under firestore.rules (UDF-AUD-269)
                    // Authoritative process flags and notifications are managed via Cloud Function cron
                    log.log(`[AutoRelieve] Relieved ${req.employeeId} (${req.employeeName}) on relieving date ${req.relievingDate}`);
                } catch (e) {
                    log.error(`[AutoRelieve] Failed to auto-relieve ${req.employeeId}:`, e);
                }
            }
        }
    }
};

export const fetchResignationRequestsByStatus = async (
    status: RequestStatus | 'ALL',
    allowedSiteIds: string[] = [],
    limitCount: number = 100
): Promise<ResignationRequest[]> => {
    try {
        const colRef = collection(db, RESIGNATION_COL);
        const constraints: QueryConstraint[] = [];

        if (status !== 'ALL') {
            constraints.push(where('status', '==', status));
        }

        if (allowedSiteIds.length > 0 && allowedSiteIds.length <= 10) {
            constraints.push(where('siteId', 'in', allowedSiteIds));
        }

        constraints.push(limit(limitCount));
        const q = query(colRef, ...constraints);
        const snap = await getDocs(q);

        let results = snap.docs.map(d => ({ ...d.data(), id: d.id } as ResignationRequest));

        if (allowedSiteIds.length > 10) {
            const siteSet = new Set(allowedSiteIds);
            results = results.filter(r => r.siteId && siteSet.has(r.siteId));
        }

        return results;
    } catch (err) {
        log.error(`Error fetching resignation requests for status ${status}:`, err);
        return [];
    }
};

// --- Disciplinary Actions ---
export const subscribeToDisciplinaryActions = (callback: (actions: DisciplinaryAction[]) => void) => {
    return onSnapshot(collection(db, DISCIPLINARY_COL), (snap) => {
        const actions = snap.docs.map(d => ({ ...d.data(), id: d.id } as DisciplinaryAction));
        callback(actions);
    });
};

export const subscribeToMyDisciplinaryActions = (employeeId: string | string[], callback: (actions: DisciplinaryAction[]) => void) => {
    const q = buildEmployeeIdQuery(DISCIPLINARY_COL, employeeId);
    return onSnapshot(q, (snap) => {
        const actions = snap.docs.map(d => ({ ...d.data(), id: d.id } as DisciplinaryAction));
        callback(actions);
    }, (error) => {
        log.error("Error subscribing to my disciplinary actions:", error);
    });
};

export const addDisciplinaryAction = async (action: DisciplinaryAction): Promise<DisciplinaryAction> => {
    const folderId = (action as any).portalId || action.employeeId;
    const safe = await uploadFilesInObject(
        action as unknown as Record<string, any>,
        `employees/${folderId}/requests/disciplinary/${action.id}`
    );
    const uploadedDocUrl = typeof safe.documentUrl === 'string' && safe.documentUrl
        ? safe.documentUrl
        : (typeof safe.document === 'string' && safe.document ? safe.document : undefined);

    const createFn = httpsCallable<
        {
            id?: string;
            employeeId: string;
            employeeName?: string;
            actionType: string;
            date: string;
            description: string;
            siteId?: string;
            documentUrl?: string;
        },
        { success: boolean; action: DisciplinaryAction }
    >(functions, 'createDisciplinaryActionServer');

    const res = await createFn({
        id: action.id,
        employeeId: action.employeeId,
        employeeName: action.employeeName,
        actionType: action.actionType,
        date: action.date,
        description: action.description,
        siteId: action.siteId,
        documentUrl: uploadedDocUrl
    });

    if (!res.data?.success || !res.data?.action) {
        throw new Error('Failed to save disciplinary action on the server.');
    }
    return res.data.action;
};

export const deleteDisciplinaryActionServerCall = async (actionId: string): Promise<void> => {
    const deleteFn = httpsCallable<{ actionId: string }, { success: boolean; actionId: string }>(
        functions,
        'deleteDisciplinaryActionServer'
    );
    const res = await deleteFn({ actionId });
    if (!res.data?.success) {
        throw new Error('Failed to delete disciplinary action on the server.');
    }
};

export const deleteWorkflowRequestServerCall = async (
    requestType: 'LEAVES' | 'ACCOUNT_UPDATES' | 'RESIGNATIONS',
    requestId: string
): Promise<{ success: boolean; requestId: string; refundedDays: number }> => {
    const deleteFn = httpsCallable<
        { requestType: 'LEAVES' | 'ACCOUNT_UPDATES' | 'RESIGNATIONS'; requestId: string },
        { success: boolean; requestId: string; refundedDays: number }
    >(functions, 'deleteWorkflowRequestServer');
    const res = await deleteFn({ requestType, requestId });
    if (!res.data?.success) {
        throw new Error('Failed to delete request on the server.');
    }
    return res.data;
};

// --- CLOUD-4: Multi-Level Approval Engine (Server-Enforced) ---
export interface ProcessRequestReviewParams {
    requestType: 'LEAVES' | 'ACCOUNT_UPDATES' | 'RESIGNATIONS';
    requestId: string;
    action: 'APPROVE' | 'REJECT' | 'REVERT';
    comment?: string;
    isBypass?: boolean;
    updatedRelievingDate?: string;
    targetLevel?: number;
}

export interface ProcessRequestReviewResult {
    success: boolean;
    requestId: string;
    status: string;
    currentLevel: number;
}

export const processRequestReview = async (
    params: ProcessRequestReviewParams
): Promise<ProcessRequestReviewResult> => {
    const fn = httpsCallable<ProcessRequestReviewParams, ProcessRequestReviewResult>(
        functions,
        'processRequestReviewServer'
    );
    const res = await fn(params);
    return res.data;
};

// --- Universal Workflow Revert ---
export const revertWorkflowRequest = async (
    collectionId: 'leave_requests' | 'account_updates' | 'resignations',
    id: string,
    targetLevel: number
) => {
    const typeMap = {
        'leave_requests': 'LEAVES',
        'account_updates': 'ACCOUNT_UPDATES',
        'resignations': 'RESIGNATIONS'
    } as const;

    // Strictly enforce server-side revert so approvalHistory, leave refunds, and Auth re-enable stay atomic (UDF-AUD-165, UDF-AUD-270)
    await processRequestReview({
        requestType: typeMap[collectionId],
        requestId: id,
        action: 'REVERT',
        targetLevel
    });
};





