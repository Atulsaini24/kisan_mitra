import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Filter,
    TrendingUp,
    MapPin,
    AlertTriangle,
    Activity,
    BarChart3,
    Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getUniqueDiseases, getUniqueCrops, mockOutbreakClusters } from '@/services/mock-disease-data';
import { Badge } from '@/components/ui/badge';
import DiseaseMapView from '@/components/map/DiseaseMapView';
import { MapErrorBoundary } from '@/components/map/MapErrorBoundary';
import AddDiseaseReportDialog from '@/components/map/AddDiseaseReportDialog';
import { diseaseService, DiseaseReport } from '@/services/disease.service';
import { useLanguage } from '@/contexts/LanguageContext';
import 'leaflet/dist/leaflet.css';

export default function DiseaseMap() {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [selectedDisease, setSelectedDisease] = useState<string>('all');
    const [selectedCrop, setSelectedCrop] = useState<string>('all');
    const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
    const [isClient, setIsClient] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // State for reports
    const [reports, setReports] = useState<DiseaseReport[]>([]);

    const diseases = getUniqueDiseases(); // We can keep using mock lists for dropdowns or fetch them too
    const crops = getUniqueCrops();

    // Fetch reports on mount and when filters change
    const fetchReports = async () => {
        setIsLoading(true);
        try {
            const data = await diseaseService.getReports({
                crop: selectedCrop,
                disease: selectedDisease,
                severity: selectedSeverity
            });
            // If DB is empty, fall back to mocks for demo purposes, or just show empty
            if (data.length === 0) {
                // For now, let's mix in mocks if DB is empty so the map isn't blank for the user initially
                // But once they add a report, we want to see IT.
                // let's just stick to DB data to prove persistence.
                setReports([]);
            } else {
                setReports(data as any);
            }
        } catch (error) {
            console.error("Failed to load reports", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        setIsClient(true);
        fetchReports();
    }, [selectedCrop, selectedDisease, selectedSeverity]);

    const handleNewReport = async (reportData: any) => {
        try {
            // Optimistic update or wait for refresh?
            // Let's call API via the service (logic moved here or in Dialog? Dialog builds the object...)
            // The Dialog currently builds a full object. We need to adapt it.

            // Actually, let's update AddDiseaseReportDialog to call the API, 
            // OR we adapt the object here.

            // The Dialog passes a full 'newReport' object with ID, date etc.
            // But the backend needs specific fields.
            // Let's assuming we update the Dialog to pass raw form data?
            // Or we just extract what we need.

            const newReport = await diseaseService.submitReport({
                diseaseType: reportData.disease,
                cropType: reportData.crop,
                latitude: reportData.lat,
                longitude: reportData.lng,
                locationName: reportData.location,
                severity: reportData.severity,
                userId: "default_user" // Matching the ID created in seed.ts
            });

            // Add to state immediately
            setReports(prev => [newReport as any, ...prev]);
            return true;
        } catch (error) {
            console.error("Failed to submit report", error);
            return false;
        }
    };

    const handleMarkSolved = (id: string) => {
        setReports(prev => prev.filter(r => r.id !== id));
        // In real app: await diseaseService.markSolved(id);
    };

    const handleVerify = (id: string) => {
        setReports(prev => prev.map(r =>
            r.id === id ? { ...r, verified: true } : r
        ));
        // In real app: await diseaseService.verifyReport(id);
    };

    // Filter reports
    const filteredReports = reports.filter(report => {
        if (selectedDisease !== 'all' && report.disease !== selectedDisease) return false;
        if (selectedCrop !== 'all' && report.crop !== selectedCrop) return false;
        if (selectedSeverity !== 'all' && report.severity.toString() !== selectedSeverity) return false;
        return true;
    });

    // Calculate statistics
    const stats = {
        totalReports: reports.length,
        activeOutbreaks: new Set(reports.map(r => r.location)).size,
        criticalOutbreaks: reports.filter(r => r.severity >= 4).length,
        avgSeverity: reports.length > 0 ? (reports.reduce((sum, r) => sum + r.severity, 0) / reports.length).toFixed(1) : '0',
        farmersProtected: reports.length * 15,
        estimatedSavings: reports.length * 25000
    };

    // Chart data - Dynamic derivation
    const severityData = [1, 2, 3, 4, 5].map(level => ({
        severity: `Level ${level}`,
        count: reports.filter(r => r.severity === level).length
    }));

    // Get unique diseases from ACTUAL reports, not mock list
    const uniqueDiseases = Array.from(new Set(reports.map(r => r.disease)));

    const diseaseData = uniqueDiseases.map(disease => ({
        name: disease.length > 15 ? disease.substring(0, 12) + '...' : disease,
        count: reports.filter(r => r.disease === disease).length
    })).sort((a, b) => b.count - a.count).slice(0, 6); // Top 6 frequent diseases

    const getSeverityColor = (severity: number) => {
        if (severity >= 4) return 'bg-red-500';
        if (severity >= 3) return 'bg-orange-500';
        if (severity >= 2) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    const getSeverityText = (severity: number) => {
        if (severity >= 4) return 'Critical';
        if (severity >= 3) return 'High';
        if (severity >= 2) return 'Medium';
        return 'Low';
    };

    const getRiskColor = (riskLevel: string): string => {
        switch (riskLevel) {
            case 'CRITICAL': return '#dc2626'; // red-600
            case 'HIGH': return '#ea580c'; // orange-600
            case 'MEDIUM': return '#ca8a04'; // yellow-600
            case 'LOW': return '#16a34a'; // green-600
            default: return '#6b7280'; // gray-500
        }
    };

    const CHART_COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];

    return (
        <div className="min-h-screen bg-gray-50 pb-8 flex flex-col">
            {/* Header */}
            <div className="bg-white border-b px-4 py-3 sticky top-0 z-20 shadow-sm shrink-0">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            {t('back')}
                        </Button>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">{t('diseaseOutbreakMap')}</h1>
                            <p className="text-sm text-gray-500">{t('systemDesc')}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <AddDiseaseReportDialog onReportSubmit={handleNewReport} />

                        {/* Quick Stats - hidden on small screens */}
                        <div className="hidden lg:flex items-center gap-4 ml-4 pl-4 border-l">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-red-600">{stats.activeOutbreaks}</div>
                                <div className="text-xs text-gray-500">{t('outbreaks')}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-blue-600">{stats.totalReports}</div>
                                <div className="text-xs text-gray-500">{t('reports')}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-green-600">
                                    ₹{(stats.estimatedSavings / 100000).toFixed(1)}L
                                </div>
                                <div className="text-xs text-gray-500">{t('savings')}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 p-4 space-y-4 max-w-7xl mx-auto w-full">
                {/* Filters */}
                <Card className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Filter className="w-4 h-4" />
                        <h3 className="font-semibold">{t('filters')}</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div>
                            <label className="text-xs text-gray-600 mb-1 block">{t('diseaseType')}</label>
                            <Select value={selectedDisease} onValueChange={setSelectedDisease}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('allDiseases')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('allDiseases')}</SelectItem>
                                    {diseases.map(disease => (
                                        <SelectItem key={disease} value={disease}>{disease}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <label className="text-xs text-gray-600 mb-1 block">{t('cropType')}</label>
                            <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('allCrops')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('allCrops')}</SelectItem>
                                    {crops.map(crop => (
                                        <SelectItem key={crop} value={crop}>{crop}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <label className="text-xs text-gray-600 mb-1 block">{t('severityLevel')}</label>
                            <Select value={selectedSeverity} onValueChange={setSelectedSeverity}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('allLevels')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('allLevels')}</SelectItem>
                                    <SelectItem value="5">Critical (5)</SelectItem>
                                    <SelectItem value="4">High (4)</SelectItem>
                                    <SelectItem value="3">Medium (3)</SelectItem>
                                    <SelectItem value="2">Low (2)</SelectItem>
                                    <SelectItem value="1">Minimal (1)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-end">
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => {
                                    setSelectedDisease('all');
                                    setSelectedCrop('all');
                                    setSelectedSeverity('all');
                                }}
                            >
                                {t('clearFilters')}
                            </Button>
                        </div>
                    </div>

                    <div className="mt-3 text-sm text-gray-600">
                        {t('showing')} <span className="font-bold text-gray-900">{filteredReports.length}</span> {t('of')} {reports.length} {t('reports')}
                    </div>
                </Card>

                {/* Mobile Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 lg:hidden">
                    <Card className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                            <div className="text-xs text-gray-600">{t('activeOutbreaks')}</div>
                        </div>
                        <div className="text-2xl font-bold text-red-600">{stats.activeOutbreaks}</div>
                    </Card>

                    <Card className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Activity className="w-4 h-4 text-blue-500" />
                            <div className="text-xs text-gray-600">{t('totalReports')}</div>
                        </div>
                        <div className="text-2xl font-bold text-blue-600">{stats.totalReports}</div>
                    </Card>
                    {/* Other stats hidden on very small screens to save space */}
                </div>

                {/* Interactive Map */}
                <Card className="overflow-hidden border shadow-md h-[500px] relative z-0">
                    {isClient ? (
                        <MapErrorBoundary>
                            <DiseaseMapView
                                reports={reports}
                                outbreaks={mockOutbreakClusters}
                                getSeverityColor={getSeverityColor}
                                getSeverityText={getSeverityText}
                                getRiskColor={getRiskColor}
                                onMarkSolved={handleMarkSolved}
                                onVerify={handleVerify}
                            />
                        </MapErrorBoundary>
                    ) : (
                        <div className="h-full flex items-center justify-center bg-gray-100">
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                                <p className="text-gray-600">Loading interactive map...</p>
                            </div>
                        </div>
                    )}
                </Card>

                {/* Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Severity Distribution */}
                    <Card className="p-4">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                            <BarChart3 className="w-4 h-4" />
                            {t('severityDistribution')}
                        </h3>
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={severityData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="severity" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 12 }} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </Card>

                    {/* Disease Types */}
                    <Card className="p-4">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                            <Activity className="w-4 h-4" />
                            {t('topDiseaseTypes')}
                        </h3>
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie
                                    data={diseaseData}
                                    dataKey="count"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    label={(entry) => `${entry.name} (${entry.count})`}
                                    labelLine={{ stroke: '#888', strokeWidth: 1 }}
                                >
                                    {diseaseData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Card>
                </div>

                {/* Disease Reports List */}
                <Card className="p-4">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-orange-500" />
                        {t('reports')} ({filteredReports.length})
                    </h2>

                    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        {filteredReports.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                No reports match the selected filters
                            </div>
                        ) : (
                            filteredReports.map((report) => (
                                <div key={report.id} className="p-3 border rounded-lg hover:bg-gray-50 transition-colors hover:shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <h3 className="font-bold text-gray-900">{report.disease}</h3>
                                                <Badge className={`${getSeverityColor(report.severity)} text-white border-0`}>
                                                    {getSeverityText(report.severity)} ({report.severity})
                                                </Badge>
                                                {report.verified && (
                                                    <Badge variant="outline" className="text-xs border-green-500 text-green-700">
                                                        ✓ Verified
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                                                <div className="flex items-center gap-1">
                                                    <MapPin className="w-3 h-3 flex-shrink-0" />
                                                    <span>{report.location}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Activity className="w-3 h-3 flex-shrink-0" />
                                                    <span>Crop: {report.crop}</span>
                                                </div>
                                                <div>
                                                    Confidence: <span className="font-medium text-gray-900">{(report.confidence * 100).toFixed(0)}%</span>
                                                </div>
                                                <div className="text-xs text-gray-400">{new Date(report.date).toLocaleDateString()}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>

                {/* Info Footer */}
                <Card className="p-4 bg-blue-50 border-blue-200">
                    <div className="flex gap-3">
                        <div className="text-blue-600 text-xl">ℹ️</div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-blue-900 mb-1">{t('diseaseTrackingSystem')}</h4>
                            <p className="text-sm text-blue-800">
                                {t('systemDesc')}
                            </p>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}
