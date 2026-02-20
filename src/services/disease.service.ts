import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface DiseaseReport {
    id: string;
    disease: string;
    crop: string;
    lat: number;
    lng: number;
    location: string;
    severity: number;
    date: string;
    confidence: number;
    verified: boolean;
}

export const diseaseService = {
    // Get all reports with optional filters
    getReports: async (filters?: { crop?: string; disease?: string; severity?: string }) => {
        try {
            const params = new URLSearchParams();
            if (filters?.crop) params.append('crop', filters.crop);
            if (filters?.disease) params.append('disease', filters.disease);
            if (filters?.severity) params.append('severity', filters.severity);

            const response = await fetch(`${API_URL}/disease-reports?${params}`);

            if (!response.ok) {
                throw new Error('Failed to fetch reports');
            }

            return await response.json() as DiseaseReport[];
        } catch (error) {
            console.error('Error fetching disease reports:', error);
            // Fallback to empty array instead of crashing
            return [];
        }
    },

    // Submit a new report
    submitReport: async (reportData: {
        diseaseType: string;
        cropType: string;
        latitude: number;
        longitude: number;
        locationName: string;
        severity: number;
        userId: string;
    }) => {
        try {
            const response = await fetch(`${API_URL}/disease-reports`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(reportData),
            });

            if (!response.ok) {
                throw new Error('Failed to submit report');
            }

            const newReport = await response.json();
            return newReport as DiseaseReport;
        } catch (error) {
            console.error('Error submitting report:', error);
            throw error;
        }
    }
};
