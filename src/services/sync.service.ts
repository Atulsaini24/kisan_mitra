import type { SyncQueueItem } from '@/types';
import { supabase } from '@/lib/supabase';

const DB_NAME = 'kisanmitra_offline';
const DB_VERSION = 1;
const SYNC_QUEUE_STORE = 'sync_queue';
const CACHE_STORE = 'cache';

export class SyncService {
    private db: IDBDatabase | null = null;
    private syncInProgress: boolean = false;

    constructor() {
        this.initDB();
    }

    /**
     * Initialize IndexedDB
     */
    private async initDB(): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;

                // Create sync queue store
                if (!db.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
                    const queueStore = db.createObjectStore(SYNC_QUEUE_STORE, { keyPath: 'id' });
                    queueStore.createIndex('status', 'status', { unique: false });
                    queueStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Create cache store
                if (!db.objectStoreNames.contains(CACHE_STORE)) {
                    const cacheStore = db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
                    cacheStore.createIndex('timestamp', 'timestamp', { unique: false });
                }
            };
        });
    }

    /**
     * Add item to sync queue
     */
    async addToQueue(item: Omit<SyncQueueItem, 'id' | 'retryCount' | 'status'>): Promise<string> {
        if (!this.db) await this.initDB();

        const queueItem: SyncQueueItem = {
            ...item,
            id: `${item.type}_${Date.now()}_${Math.random().toString(36).substring(7)}`,
            retryCount: 0,
            status: 'pending',
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readwrite');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const request = store.add(queueItem);

            request.onsuccess = () => resolve(queueItem.id);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Get all pending items in queue
     */
    async getPendingItems(): Promise<SyncQueueItem[]> {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readonly');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const index = store.index('status');
            const request = index.getAll('pending');

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Sync all pending items
     */
    async sync(): Promise<{ success: number; failed: number }> {
        if (this.syncInProgress) {
            return { success: 0, failed: 0 };
        }

        if (!navigator.onLine) {
            console.log('Offline - skipping sync');
            return { success: 0, failed: 0 };
        }

        this.syncInProgress = true;
        let success = 0;
        let failed = 0;

        try {
            const pendingItems = await this.getPendingItems();

            for (const item of pendingItems) {
                try {
                    await this.syncItem(item);
                    await this.updateItemStatus(item.id, 'completed');
                    success++;
                } catch (error) {
                    console.error(`Failed to sync item ${item.id}:`, error);
                    await this.updateItemStatus(item.id, 'failed');
                    await this.incrementRetryCount(item.id);
                    failed++;
                }
            }
        } finally {
            this.syncInProgress = false;
        }

        return { success, failed };
    }

    /**
     * Sync individual item based on type
     */
    private async syncItem(item: SyncQueueItem): Promise<void> {
        switch (item.type) {
            case 'chat':
                await this.syncChatMessage(item.data);
                break;
            case 'diagnosis':
                await this.syncDiagnosis(item.data);
                break;
            case 'profile':
                await this.syncProfile(item.data);
                break;
            case 'crop':
                await this.syncCrop(item.data);
                break;
            default:
                throw new Error(`Unknown sync type: ${item.type}`);
        }
    }

    /**
     * Sync chat message
     */
    private async syncChatMessage(data: any): Promise<void> {
        const { error } = await supabase
            .from('messages')
            .insert({
                conversation_id: data.conversationId,
                role: data.role,
                content: data.content,
                metadata: data.metadata,
            });

        if (error) throw error;
    }

    /**
     * Sync diagnosis
     */
    private async syncDiagnosis(data: any): Promise<void> {
        const { error } = await supabase
            .from('diagnoses')
            .insert({
                user_id: data.userId,
                image_url: data.imageUrl,
                crop_type: data.cropType,
                detected_diseases: data.diseases,
                confidence_scores: data.confidenceScores,
                recommendations: data.recommendations,
                location: data.location,
            });

        if (error) throw error;
    }

    /**
     * Sync profile
     */
    private async syncProfile(data: any): Promise<void> {
        const { error } = await supabase
            .from('farmer_profiles')
            .upsert(data);

        if (error) throw error;
    }

    /**
     * Sync crop
     */
    private async syncCrop(data: any): Promise<void> {
        const { error } = await supabase
            .from('crops')
            .upsert(data);

        if (error) throw error;
    }

    /**
     * Update item status
     */
    private async updateItemStatus(id: string, status: SyncQueueItem['status']): Promise<void> {
        if (!this.db) return;

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readwrite');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const request = store.get(id);

            request.onsuccess = () => {
                const item = request.result;
                if (item) {
                    item.status = status;
                    store.put(item);
                }
                resolve();
            };

            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Increment retry count
     */
    private async incrementRetryCount(id: string): Promise<void> {
        if (!this.db) return;

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readwrite');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const request = store.get(id);

            request.onsuccess = () => {
                const item = request.result;
                if (item) {
                    item.retryCount = (item.retryCount || 0) + 1;
                    store.put(item);
                }
                resolve();
            };

            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Cache data for offline access
     */
    async cacheData(key: string, data: any, ttl: number = 3600000): Promise<void> {
        if (!this.db) await this.initDB();

        const cacheItem = {
            key,
            data,
            timestamp: Date.now(),
            ttl,
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([CACHE_STORE], 'readwrite');
            const store = transaction.objectStore(CACHE_STORE);
            const request = store.put(cacheItem);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Get cached data
     */
    async getCachedData(key: string): Promise<any | null> {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([CACHE_STORE], 'readonly');
            const store = transaction.objectStore(CACHE_STORE);
            const request = store.get(key);

            request.onsuccess = () => {
                const item = request.result;
                if (!item) {
                    resolve(null);
                    return;
                }

                // Check if cache is expired
                if (Date.now() - item.timestamp > item.ttl) {
                    resolve(null);
                    return;
                }

                resolve(item.data);
            };

            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Clear completed items from queue
     */
    async clearCompleted(): Promise<void> {
        if (!this.db) return;

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readwrite');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const index = store.index('status');
            const request = index.openCursor('completed');

            request.onsuccess = (event) => {
                const cursor = (event.target as IDBRequest).result;
                if (cursor) {
                    cursor.delete();
                    cursor.continue();
                } else {
                    resolve();
                }
            };

            request.onerror = () => reject(request.error);
        });
    }

    /**
     * Get queue status
     */
    async getQueueStatus(): Promise<{
        pending: number;
        syncing: number;
        failed: number;
        completed: number;
    }> {
        if (!this.db) await this.initDB();

        const statuses = ['pending', 'syncing', 'failed', 'completed'];
        const counts: any = {};

        for (const status of statuses) {
            counts[status] = await this.getCountByStatus(status);
        }

        return counts;
    }

    /**
     * Get count by status
     */
    private async getCountByStatus(status: string): Promise<number> {
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([SYNC_QUEUE_STORE], 'readonly');
            const store = transaction.objectStore(SYNC_QUEUE_STORE);
            const index = store.index('status');
            const request = index.count(status);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

// Export singleton instance
export const syncService = new SyncService();

// Auto-sync when online
if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
        console.log('Back online - syncing...');
        syncService.sync().then(result => {
            console.log('Sync complete:', result);
        });
    });

    // Periodic sync every 5 minutes
    setInterval(() => {
        if (navigator.onLine) {
            syncService.sync();
        }
    }, 5 * 60 * 1000);
}
