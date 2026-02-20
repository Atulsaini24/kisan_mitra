
import { tfliteService, type TestResult } from './tflite.service';

export interface BatchItem {
    id: string;
    file: File;
    status: 'pending' | 'processing' | 'completed' | 'error';
    result?: TestResult;
    error?: string;
}

export class BatchProcessingService {
    private static MAX_CONCURRENT = 3;

    async processBatch(
        files: File[],
        onProgress: (items: BatchItem[]) => void
    ): Promise<BatchItem[]> {
        let items: BatchItem[] = files.map(file => ({
            id: Math.random().toString(36).substring(2, 9),
            file,
            status: 'pending'
        }));

        // Initial update
        onProgress([...items]);

        const queue = [...items];
        const activePromises: Promise<void>[] = [];

        // Helper to update item status
        const updateItem = (id: string, updates: Partial<BatchItem>) => {
            items = items.map(i => i.id === id ? { ...i, ...updates } : i);
            onProgress([...items]);
        };

        while (queue.length > 0 || activePromises.length > 0) {
            // Fill active promises up to MAX_CONCURRENT
            while (queue.length > 0 && activePromises.length < BatchProcessingService.MAX_CONCURRENT) {
                const item = queue.shift()!;
                updateItem(item.id, { status: 'processing' });

                const promise = this.processItem(item).then(result => {
                    updateItem(item.id, {
                        status: result.status,
                        result: result.result,
                        error: result.error
                    });

                    // Remove from active promises
                    const index = activePromises.indexOf(promise);
                    if (index > -1) {
                        activePromises.splice(index, 1);
                    }
                });

                activePromises.push(promise);
            }

            // Wait for at least one to finish before looping again
            if (activePromises.length > 0) {
                await Promise.race(activePromises);
            }
        }

        return items;
    }

    private async processItem(item: BatchItem): Promise<BatchItem> {
        try {
            // Use the first result from all strategies as the main result for now
            const results = await tfliteService.predictAllStrategies(item.file);

            if (results && results.length > 0) {
                return { ...item, status: 'completed', result: results[0] };
            } else {
                return { ...item, status: 'error', error: 'No disease detected or model error' };
            }
        } catch (error) {
            console.error(`Error processing batch item ${item.id}:`, error);
            return {
                ...item,
                status: 'error',
                error: error instanceof Error ? error.message : 'Unknown error during processing'
            };
        }
    }
}

export const batchProcessingService = new BatchProcessingService();
