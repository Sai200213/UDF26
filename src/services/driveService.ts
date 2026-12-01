/**
 * DRIVE SERVICE - CLOUD MIGRATED (UDF-AUD-342)
 * All Google Drive & Sheets operations run strictly server-side via Google Cloud Functions.
 */
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase/config';
import log from "@/src/utils/logger";

export const renameEmployeeFolder = async (oldName: string, newName: string, recordId?: string): Promise<void> => {
    log.log(`[DRIVE_SERVICE] Renaming folder: ${oldName} -> ${newName} (server-managed).`);
    const resolvedId = recordId || newName.split(' - ')[0]?.trim() || newName;
    if (!resolvedId) return;
    await syncEmployeeToGoogleDrive(resolvedId, 'employee');
};

export const approveEmployeeFolder = async (oldFolderName: string, newFolderName: string, recordId?: string): Promise<void> => {
    log.log(`[DRIVE_SERVICE] Approve folder: ${oldFolderName} -> ${newFolderName}`);
    const resolvedId = recordId || (newFolderName ? newFolderName.split(' - ')[0]?.trim() || newFolderName : '');
    if (!resolvedId) return;
    await syncEmployeeToGoogleDrive(resolvedId, 'employee');
};

export const createEmployeeFolder = async (employeeName: string, uniqueId: string): Promise<void> => {
    log.log(`[DRIVE_SERVICE] createEmployeeFolder for ${employeeName} (${uniqueId})`);
    if (!uniqueId) return;
    await syncEmployeeToGoogleDrive(uniqueId, 'employee');
};

export const syncEmployeeToGoogleDrive = async (recordId: string, targetType?: string) => {
    const fn = httpsCallable<{ recordId: string; targetType?: string }, { success: boolean; count: number; folderUrl?: string }>(functions, 'syncEmployeeToGoogleDriveServer');
    return await fn({ recordId, targetType });
};

export const syncSubmissionToSheets = async (submissionId: string) => {
    const fn = httpsCallable<{ submissionId: string }, { success: boolean; status?: string }>(functions, 'syncSubmissionToSheetsServer');
    return await fn({ submissionId });
};
