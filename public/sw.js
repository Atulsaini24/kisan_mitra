// Service Worker for KisanMitra AI PWA
// Provides offline functionality and background sync

const CACHE_VERSION = 'v2';
const CACHE_NAME = `kisanmitra-${CACHE_VERSION}`;

// Assets to cache on install
// Assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/offline.html',
    '/kisan_model.tflite',
    '/labels.txt',
    '/tflite/tf.min.js',
    '/tflite/tf-tflite.min.js',
    '/tflite/tflite_model.js',
    '/tflite/tflite_web_api_cc.wasm',
    '/tflite/tflite_web_api_cc_simd.wasm',
    // '/tflite/tflite_web_api_cc_threaded.wasm', // Optional: Threaded builds check for Cross-Origin isolation
    // '/tflite/tflite_web_api_cc_simd_threaded.wasm',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing service worker...');

    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[SW] Caching static assets');
            return cache.addAll(STATIC_ASSETS);
        }).then(() => {
            return self.skipWaiting();
        })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating service worker...');

    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => {
                        console.log('[SW] Deleting old cache:', name);
                        return caches.delete(name);
                    })
            );
        }).then(() => {
            return self.clients.claim();
        })
    );
});

// Fetch event - Network-first strategy for development, cache as fallback
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }

    // Skip API calls (let them go to network)
    if (url.pathname.startsWith('/api/') ||
        url.hostname.includes('supabase.co') ||
        url.hostname.includes('openai.com') ||
        url.hostname.includes('roboflow.com') ||
        url.hostname.includes('openweathermap.org')) {
        return;
    }

    // Network-first strategy: Always try network first, fallback to cache
    event.respondWith(
        fetch(request)
            .then((response) => {
                // Don't cache non-successful responses
                if (!response || response.status !== 200 || response.type === 'error') {
                    return response;
                }

                // Clone the response
                const responseToCache = response.clone();

                // Update cache with fresh response
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(request, responseToCache);
                });

                return response;
            })
            .catch(() => {
                // Network failed, try cache as fallback
                return caches.match(request).then((cachedResponse) => {
                    if (cachedResponse) {
                        console.log('[SW] Serving from cache (offline):', request.url);
                        return cachedResponse;
                    }

                    // If both network and cache fail, show offline page for documents
                    if (request.destination === 'document') {
                        return caches.match('/offline.html');
                    }
                });
            })
    );
});

// Background sync event
self.addEventListener('sync', (event) => {
    console.log('[SW] Background sync triggered:', event.tag);

    if (event.tag === 'sync-queue') {
        event.waitUntil(syncQueuedData());
    }
});

// Sync queued data
async function syncQueuedData() {
    try {
        // Open IndexedDB
        const db = await openDB();
        const transaction = db.transaction(['sync_queue'], 'readonly');
        const store = transaction.objectStore('sync_queue');
        const index = store.index('status');
        const pendingItems = await getAllFromIndex(index, 'pending');

        console.log('[SW] Syncing', pendingItems.length, 'pending items');

        for (const item of pendingItems) {
            try {
                await syncItem(item);
                await updateItemStatus(db, item.id, 'completed');
            } catch (error) {
                console.error('[SW] Failed to sync item:', error);
                await updateItemStatus(db, item.id, 'failed');
            }
        }

        // Notify all clients about sync completion
        const clients = await self.clients.matchAll();
        clients.forEach((client) => {
            client.postMessage({
                type: 'SYNC_COMPLETE',
                count: pendingItems.length,
            });
        });
    } catch (error) {
        console.error('[SW] Sync error:', error);
    }
}

// Helper: Open IndexedDB
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('kisanmitra_offline', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Helper: Get all items from index
function getAllFromIndex(index, key) {
    return new Promise((resolve, reject) => {
        const request = index.getAll(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Helper: Update item status
async function updateItemStatus(db, id, status) {
    const transaction = db.transaction(['sync_queue'], 'readwrite');
    const store = transaction.objectStore('sync_queue');
    const item = await new Promise((resolve, reject) => {
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    if (item) {
        item.status = status;
        await new Promise((resolve, reject) => {
            const request = store.put(item);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

// Helper: Sync individual item
async function syncItem(item) {
    // This would make actual API calls to sync data
    // For now, just a placeholder
    console.log('[SW] Syncing item:', item.type, item.id);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 100));
}

// Push notification event
self.addEventListener('push', (event) => {
    const data = event.data?.json() || {};

    const options = {
        body: data.body || 'New update from KisanMitra',
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        vibrate: [200, 100, 200],
        data: data.data || {},
        actions: data.actions || [],
    };

    event.waitUntil(
        self.registration.showNotification(data.title || 'KisanMitra AI', options)
    );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    event.waitUntil(
        self.clients.matchAll({ type: 'window' }).then((clientList) => {
            // If app is already open, focus it
            for (const client of clientList) {
                if (client.url === '/' && 'focus' in client) {
                    return client.focus();
                }
            }

            // Otherwise, open new window
            if (self.clients.openWindow) {
                return self.clients.openWindow('/');
            }
        })
    );
});

// Message event - handle messages from clients
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (event.data && event.data.type === 'SYNC_NOW') {
        self.registration.sync.register('sync-queue');
    }
});

console.log('[SW] Service worker loaded');
