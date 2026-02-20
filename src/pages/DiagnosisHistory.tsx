/**
 * Diagnosis History Page
 * Displays past crop diagnoses with filtering and search
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Calendar,
    Search,
    Filter,
    MoreVertical,
    Download,
    Trash2,
    Eye,
    MapPin,
    Sprout
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { diagnosisService, type DiagnosisFilters } from '@/services/diagnosis.service';

type Diagnosis = {
    id: string;
    user_id: string | null;
    image_url: string;
    disease_name: string;
    scientific_name: string | null;
    confidence: number;
    severity: string | null;
    treatment: any;
    crop_type: string | null;
    field_size: number | null;
    location_lat: number | null;
    location_lng: number | null;
    location_name: string | null;
    weather_data: any;
    quality_score: number | null;
    created_at: string | null;
    updated_at: string | null;
};

const DiagnosisHistory = () => {
    const navigate = useNavigate();
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState<DiagnosisFilters>({
        limit: 50
    });

    useEffect(() => {
        fetchHistory();
    }, [filters]);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const { data } = await diagnosisService.getHistory(filters);
            setDiagnoses(data);
        } catch (error) {
            console.error('Error fetching history:', error);
            toast({
                title: "Error",
                description: "Failed to load diagnosis history. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setFilters(prev => ({
            ...prev,
            diseaseName: searchTerm || undefined
        }));
    };

    const handleSeverityFilter = (value: string) => {
        setFilters(prev => ({
            ...prev,
            severity: value === 'all' ? undefined : value
        }));
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this diagnosis?')) return;

        try {
            await diagnosisService.deleteDiagnosis(id);
            setDiagnoses(prev => prev.filter(d => d.id !== id));
            toast({
                title: "Success",
                description: "Diagnosis deleted successfully",
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete diagnosis",
                variant: "destructive"
            });
        }
    };

    const getSeverityColor = (severity: string | null) => {
        switch (severity?.toLowerCase()) {
            case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
            case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
            case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate('/')}
                            className="rounded-full hover:bg-gray-200 dark:hover:bg-gray-800"
                        >
                            <ArrowLeft className="h-6 w-6" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Diagnosis History</h1>
                            <p className="text-gray-600 dark:text-gray-400">Track and manage your crop health records</p>
                        </div>
                    </div>

                    <Button onClick={() => navigate('/scan')} className="bg-green-600 hover:bg-green-700 text-white">
                        <ScanIcon className="mr-2 h-4 w-4" />
                        New Scan
                    </Button>
                </div>

                {/* Filters & Search */}
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm mb-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search by disease name..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="secondary">Search</Button>
                        </form>

                        <div className="flex gap-2">
                            <Select onValueChange={handleSeverityFilter}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Severity" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Severities</SelectItem>
                                    <SelectItem value="critical">Critical</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="low">Low</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button variant="outline" size="icon">
                                <Filter className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* List View */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                    </div>
                ) : diagnoses.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl shadow-sm border-2 border-dashed border-gray-300 dark:border-gray-700">
                        <Sprout className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No records found</h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">Start by scanning detailed crop images</p>
                        <Button onClick={() => navigate('/scan')} variant="outline">
                            Start Scanning
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {diagnoses.map((diagnosis) => (
                            <div
                                key={diagnosis.id}
                                className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-4 hover:shadow-md transition-shadow"
                            >
                                {/* Image Thumbnail */}
                                <div className="w-full md:w-32 h-32 md:h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                    <img
                                        src={diagnosis.image_url}
                                        alt={diagnosis.disease_name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                {/* Content */}
                                <div className="flex-1">
                                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                                {diagnosis.disease_name}
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                                                {diagnosis.scientific_name}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium self-start ${getSeverityColor(diagnosis.severity)}`}>
                                            {diagnosis.severity?.toUpperCase() || 'UNKNOWN'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm text-gray-600 dark:text-gray-400">
                                        <div className="flex items-center gap-1">
                                            <Calendar className="h-4 w-4" />
                                            {format(new Date(diagnosis.created_at), 'MMM d, yyyy')}
                                        </div>
                                        {diagnosis.location_name && (
                                            <div className="flex items-center gap-1">
                                                <MapPin className="h-4 w-4" />
                                                {diagnosis.location_name}
                                            </div>
                                        )}
                                        <div className="flex items-center gap-1">
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {diagnosis.confidence.toFixed(1)}%
                                            </span>
                                            Confidence
                                        </div>
                                        {diagnosis.crop_type && (
                                            <div className="flex items-center gap-1">
                                                <Sprout className="h-4 w-4" />
                                                {diagnosis.crop_type}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex md:flex-col justify-end gap-2 border-t md:border-t-0 pt-4 md:pt-0 border-gray-100 dark:border-gray-700">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => navigate(`/scan?id=${diagnosis.id}`)}>
                                                <Eye className="mr-2 h-4 w-4" /> View Details
                                            </DropdownMenuItem>
                                            <DropdownMenuItem>
                                                <Download className="mr-2 h-4 w-4" /> Download Report
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                className="text-red-600 focus:text-red-600"
                                                onClick={() => handleDelete(diagnosis.id)}
                                            >
                                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const ScanIcon = ({ className }: { className?: string }) => (
    <svg
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        <circle cx="12" cy="12" r="3" />
        <path d="m16 16-1.9-1.9" />
        <path d="m16 8-1.9 1.9" />
        <path d="m8 8 1.9 1.9" />
        <path d="m8 16 1.9-1.9" />
    </svg>
);

export default DiagnosisHistory;
