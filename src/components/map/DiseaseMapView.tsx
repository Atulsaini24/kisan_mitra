import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Check, CheckCircle2, Phone, User, ExternalLink, AlertTriangle } from 'lucide-react';

// Fix Leaflet's default icon issue in React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface DiseaseMapViewProps {
    reports: any[];
    outbreaks: any[];
    getSeverityColor: (severity: number) => string;
    getSeverityText: (severity: number) => string;
    getRiskColor: (riskLevel: string) => string;
    onMarkSolved: (id: string) => void;
    onVerify: (id: string) => void;
}

const getSeverityHexColor = (severity: number) => {
    if (severity >= 4) return '#ef4444';
    if (severity >= 3) return '#f97316';
    if (severity >= 2) return '#eab308';
    return '#22c55e';
};

// Component to fit map bounds to India or reports
function FitBounds({ reports }: { reports: any[] }) {
    const map = useMap();
    useEffect(() => {
        if (reports.length > 0) {
            const bounds = L.latLngBounds(reports.map(r => [r.lat, r.lng]));
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
        } else {
            // Default India bounds
            map.setView([22.5937, 78.9629], 5);
        }
    }, [map, reports]);
    return null;
}

const DiseaseMapView = ({ reports, outbreaks, getSeverityColor, getSeverityText, getRiskColor, onMarkSolved, onVerify }: DiseaseMapViewProps) => {
    const [geoJsonData, setGeoJsonData] = useState<any>(null);

    // Fetch India GeoJSON
    useEffect(() => {
        fetch('https://raw.githubusercontent.com/geohacker/india/master/state/india_telengana.geojson')
            .then(res => res.json())
            .then(data => setGeoJsonData(data))
            .catch(err => console.error("Failed to load India GeoJSON", err));
    }, []);

    // Group reports by location (lat,lng)
    const groupedReports = useMemo(() => {
        const groups: { [key: string]: any[] } = {};
        reports.forEach(report => {
            const key = `${report.lat},${report.lng}`;
            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(report);
        });
        return Object.values(groups);
    }, [reports]);

    // AI Forecast State
    const [isPredicting, setIsPredicting] = useState(false);
    const [forecastDay, setForecastDay] = useState(0); // 0 to 7

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isPredicting && forecastDay < 7) {
            interval = setInterval(() => {
                setForecastDay(prev => prev + 1);
            }, 1000);
        } else if (forecastDay >= 7) {
            setIsPredicting(false); // Stop after 7 days
        }
        return () => clearInterval(interval);
    }, [isPredicting, forecastDay]);

    // Simulated "Ghost Markers" for prediction
    const predictedReports = useMemo(() => {
        if (forecastDay === 0) return [];

        const ghosts: any[] = [];
        // For each real group, spawn ghosts in South-East direction (wind)
        groupedReports.forEach(group => {
            const seed = group[0];
            // Spawn 1 ghost per day of forecast
            for (let i = 1; i <= forecastDay; i++) {
                // Determine spread distance (0.1 degree approx 11km)
                // Random drift mostly SE
                const latDrift = -(i * 0.05) + (Math.random() * 0.02);
                const lngDrift = (i * 0.05) + (Math.random() * 0.02);

                ghosts.push({
                    ...seed,
                    id: `ghost-${seed.id}-${i}`,
                    lat: seed.lat + latDrift,
                    lng: seed.lng + lngDrift,
                    isGhost: true,
                    severity: Math.min(3, Math.ceil(i / 2)) // Severity increases over time
                });
            }
        });
        return ghosts;
    }, [groupedReports, forecastDay]);

    // Panic Button Logic
    const [isPanicking, setIsPanicking] = useState(false);
    const handlePanic = () => {
        if (confirm("🚨 BROADCAST EMERGENCY ALERT? \n\nThis will notify all farmers within 10km radius.")) {
            setIsPanicking(true);
            const audio = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg'); // Placeholder siren
            audio.volume = 0.5;
            audio.play().catch(e => console.log("Audio play failed", e));

            // Simulate network response
            setTimeout(() => alert("📡 Alert Broadcasted to 1,240 Devices!"), 500);
            setTimeout(() => setIsPanicking(false), 5000);
        }
    };

    // Placeholder for geoJsonData, assuming it would be passed as a prop or fetched

    return (
        <div className="relative h-full w-full z-0">
            {/* Panic Overlay */}
            {isPanicking && (
                <div className="absolute inset-0 z-[1000] pointer-events-none flex items-center justify-center overflow-hidden">
                    <div className="absolute w-20 h-20 bg-red-500 rounded-full animate-radar opacity-50" />
                    <div className="absolute w-20 h-20 bg-red-500 rounded-full animate-radar opacity-50 delay-75" />
                    <div className="absolute w-20 h-20 bg-red-500 rounded-full animate-radar opacity-50 delay-150" />
                    <div className="bg-red-600/90 text-white font-black text-2xl px-8 py-4 rounded-xl border-4 border-red-400 rotate-[-5deg] animate-pulse shadow-2xl backdrop-blur-sm">
                        🚨 BROADCASTING ALERT 🚨
                    </div>
                </div>
            )}

            <MapContainer
                center={[22.0, 78.0]}
                zoom={5}
                scrollWheelZoom={true}
                className="h-full w-full"
                style={{ height: '100%', width: '100%' }}
            >
                <FitBounds reports={reports} />

                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url={isPredicting ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
                />

                {/* India Map Borders */}
                {geoJsonData && (
                    <GeoJSON
                        data={geoJsonData}
                        style={{
                            color: isPredicting ? '#ef4444' : '#166534',
                            weight: 1.5,
                            fillColor: isPredicting ? '#7f1d1d' : '#dcfce7',
                            fillOpacity: isPredicting ? 0.3 : 0.1
                        }}
                    />
                )}

                {/* Simulated Ghosts */}
                {isPredicting && predictedReports.map((ghost, idx) => (
                    <Circle
                        key={ghost.id}
                        center={[ghost.lat, ghost.lng]}
                        radius={15000 + (forecastDay * 2000)} // Growing radius
                        pathOptions={{
                            color: 'transparent',
                            fillColor: '#ef4444',
                            fillOpacity: 0.4
                        }}
                    />
                ))}

                {/* Outbreak Zones */}
                {outbreaks.map((outbreak, idx) => (
                    <Circle
                        key={`outbreak-${idx}`}
                        center={[outbreak.centerLat, outbreak.centerLng]}
                        pathOptions={{
                            color: getRiskColor(outbreak.riskLevel),
                            fillColor: getRiskColor(outbreak.riskLevel),
                            fillOpacity: 0.2
                        }}
                        radius={outbreak.radius * (isPredicting ? (1 + (forecastDay * 0.2)) : 1000)} // Expand in predict mode
                    >
                        <Popup>
                            <div className="p-1">
                                <div className="flex items-center gap-2 mb-1 font-bold text-sm">
                                    <AlertTriangle className="w-4 h-4 text-red-500" />
                                    {outbreak.region} Outbreak
                                </div>
                                <div className="text-xs">
                                    Risk: {outbreak.riskLevel} <br />
                                    Disease: {outbreak.disease}
                                </div>
                            </div>
                        </Popup>
                    </Circle>
                ))}

                {/* Disease Report Markers - Real */}
                {groupedReports.map((group, idx) => {
                    const mainReport = group[0];
                    const position: [number, number] = [mainReport.lat, mainReport.lng];
                    const maxSeverity = Math.max(...group.map(r => r.severity));
                    const severityHex = getSeverityHexColor(maxSeverity);
                    const count = group.length;

                    const customIcon = L.divIcon({
                        className: `custom-div-icon`,
                        html: `
                            <div style="
                                background-color: ${severityHex};
                                width: ${count > 1 ? '24px' : '16px'};
                                height: ${count > 1 ? '24px' : '16px'};
                                border-radius: 50%;
                                border: 2px solid white;
                                box-shadow: 0 0 10px ${severityHex};
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: white;
                                font-weight: bold;
                                font-size: 11px;
                            ">
                                ${count > 1 ? count : ''}
                            </div>
                        `,
                        iconSize: [count > 1 ? 24 : 16, count > 1 ? 24 : 16],
                        iconAnchor: [count > 1 ? 12 : 8, count > 1 ? 12 : 8]
                    });

                    return (
                        <Marker
                            key={`group-${idx}`}
                            position={position}
                            icon={customIcon}
                        >
                            <Popup className="custom-popup" maxWidth={300}>
                                <div className="font-sans max-h-[300px] overflow-y-auto pr-1">
                                    <div className="flex items-center justify-between mb-3 border-b pb-2">
                                        <span className="font-bold text-gray-900">
                                            {count} Report{count > 1 ? 's' : ''} at location
                                        </span>
                                    </div>
                                    <div className="space-y-4">
                                        {group.map((report) => (
                                            <div key={report.id} className="border-b last:border-0 pb-3 last:pb-0">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="font-bold text-sm text-gray-900">{report.disease}</span>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getSeverityColor(report.severity)}`}>
                                                        {getSeverityText(report.severity)}
                                                    </span>
                                                </div>
                                                <div className="text-[11px] text-gray-500 mb-2">
                                                    Reported {(() => {
                                                        try {
                                                            const date = new Date(report.timestamp);
                                                            return isNaN(date.getTime()) ? 'recently' : formatDistanceToNow(date) + ' ago';
                                                        } catch (e) {
                                                            return 'recently';
                                                        }
                                                    })()}
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 px-2 text-[10px] gap-1 border-green-200 text-green-700 hover:bg-green-50"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onMarkSolved(report.id);
                                                        }}
                                                    >
                                                        <Check className="w-3 h-3" /> Mark Solved
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-7 px-2 text-[10px] gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onVerify(report.id);
                                                        }}
                                                    >
                                                        <CheckCircle2 className="w-3 h-3" /> Verify
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}
            </MapContainer>

            {/* Controls Layer */}
            <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
                {/* Forecast Toggle */}
                <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-md p-2 rounded-xl shadow-xl border border-blue-200 dark:border-blue-800">
                    <Button
                        size="sm"
                        variant={isPredicting ? "destructive" : "default"}
                        onClick={() => {
                            if (isPredicting) {
                                setIsPredicting(false);
                                setForecastDay(0);
                            } else {
                                setIsPredicting(true);
                                setForecastDay(0);
                            }
                        }}
                        className="w-full flex items-center gap-2 shadow-sm font-bold"
                    >
                        {isPredicting ? "⏹ Stop Prediction" : "🔮 Forecast Spread"}
                    </Button>
                    {isPredicting && (
                        <div className="mt-2 text-center">
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                                Prediction: Day {forecastDay}
                            </div>
                            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-red-500 transition-all duration-1000 ease-linear"
                                    style={{ width: `${(forecastDay / 7) * 100}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Panic Button */}
                <button
                    onClick={handlePanic}
                    className="w-14 h-14 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-2xl flex items-center justify-center group relative overflow-hidden transition-transform active:scale-95"
                    title="EMERGENCY ALERT"
                >
                    <div className="absolute inset-0 bg-red-400 rounded-full animate-ping opacity-75 group-hover:opacity-100" />
                    <AlertTriangle className="h-6 w-6 relative z-10" />
                </button>
            </div>

            {/* Simulated Incoming Response Toast */}
            {isPanicking && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col gap-2 w-max">
                    <div className="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom fade-in duration-300">
                        <CheckCircle2 className="w-4 h-4" /> 14 Farmers Acknowledged
                    </div>
                    <div className="bg-yellow-500 text-black px-4 py-2 rounded-lg shadow-lg text-sm font-bold flex items-center gap-2 animate-in slide-in-from-bottom fade-in duration-500 delay-100">
                        <Phone className="w-4 h-4" /> sarpanch is Calling...
                    </div>
                </div>
            )}
        </div>
    );
};

export default DiseaseMapView;
