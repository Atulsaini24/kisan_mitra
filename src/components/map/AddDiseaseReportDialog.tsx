import { useState, useRef } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Slider } from '@/components/ui/slider';
import { MapPin, Upload, AlertTriangle, Loader2, Check, ChevronsUpDown, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from "@/lib/utils";
import { COMMON_DISEASES, getCoordinatesForLocation } from '@/services/geo-utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface AddDiseaseReportDialogProps {
    onReportSubmit: (report: any) => void;
}

export default function AddDiseaseReportDialog({ onReportSubmit }: AddDiseaseReportDialogProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [severity, setSeverity] = useState([3]);

    // Form states
    const [disease, setDisease] = useState('');
    const [openCombobox, setOpenCombobox] = useState(false);
    const [crop, setCrop] = useState('');
    const [location, setLocation] = useState('');

    const [confidence, setConfidence] = useState([90]);

    // Restored Fields
    const [reporterName, setReporterName] = useState('');
    const [reporterMobile, setReporterMobile] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const getSeverityLabel = (val: number) => {
        if (val <= 2) return t("mild");
        if (val === 3) return "Medium";
        if (val === 4) return "High";
        return t("critical");
    };

    const getSeverityColor = (val: number) => {
        if (val <= 2) return "text-green-600";
        if (val === 3) return "text-yellow-600";
        if (val === 4) return "text-orange-600";
        return "text-red-600";
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!disease || !crop || !location || !reporterName || !reporterMobile) {
            toast.error("Missing Fields", { description: "Please fill in all details including contact info." });
            return;
        }

        setSubmitting(true);

        // Get coordinates based on location name
        const coords = getCoordinatesForLocation(location);

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const newReport = {
            id: Date.now(),
            disease: disease,
            crop: crop,
            severity: severity[0],
            date: new Date().toISOString(),
            location: location,
            lat: coords.lat,
            lng: coords.lng,
            confidence: confidence[0] / 100,
            verified: false,
            reporterName,
            reporterMobile,
            imageUrl: imagePreview
        };

        onReportSubmit(newReport);

        toast.success("Disease Reported Successfully", {
            description: coords.found
                ? `Marker added at ${location}`
                : `Marker added (Approximated for ${location})`
        });

        setSubmitting(false);
        setOpen(false);
        // Reset form
        setDisease('');
        setCrop('');
        setLocation('');
        setSeverity([3]);
        setConfidence([90]);
        setReporterName('');
        setReporterMobile('');
        setImageFile(null);
        setImagePreview(null);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-red-600 hover:bg-red-700 text-white gap-2 shadow-lg hover:shadow-xl transition-all">
                    <AlertTriangle className="w-4 h-4" />
                    {t('reportOutbreak')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-red-600">
                        <AlertTriangle className="w-5 h-5" />
                        {t('reportDiseaseOutbreak')}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 mt-2">

                    {/* Reporter Info - Restored */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>{t('yourName')} <span className="text-red-500">*</span></Label>
                            <Input
                                placeholder={t('enterYourName')}
                                value={reporterName}
                                onChange={(e) => setReporterName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>{t('mobileNumber')} <span className="text-red-500">*</span></Label>
                            <Input
                                placeholder={t('forFarmersToContact')}
                                value={reporterMobile}
                                onChange={(e) => setReporterMobile(e.target.value)}
                                required
                                type="tel"
                            />
                        </div>
                    </div>

                    <div className="space-y-2 flex flex-col">
                        <Label>{t('diseaseName')} <span className="text-red-500">*</span></Label>
                        <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCombobox}
                                    className="w-full justify-between"
                                >
                                    {disease ? disease : t('selectOrSearchDisney')}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0">
                                <Command>
                                    <CommandInput placeholder="Search disease..." />
                                    <CommandList>
                                        <CommandEmpty>No disease found. Type to add.</CommandEmpty>
                                        <CommandGroup>
                                            {COMMON_DISEASES.map((d) => (
                                                <CommandItem
                                                    key={d}
                                                    value={d}
                                                    onSelect={(currentValue) => {
                                                        setDisease(currentValue === disease ? "" : currentValue)
                                                        setOpenCombobox(false)
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            disease === d ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {d}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>{t('cropType')} <span className="text-red-500">*</span></Label>
                            <Select value={crop} onValueChange={setCrop} required>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('selectCrop')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Wheat">Wheat</SelectItem>
                                    <SelectItem value="Rice">Rice</SelectItem>
                                    <SelectItem value="Cotton">Cotton</SelectItem>
                                    <SelectItem value="Sugarcane">Sugarcane</SelectItem>
                                    <SelectItem value="Maize">Maize</SelectItem>
                                    <SelectItem value="Tomato">Tomato</SelectItem>
                                    <SelectItem value="Potato">Potato</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>{t('locationCityState')} <span className="text-red-500">*</span></Label>
                            <div className="relative">
                                <MapPin className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                                <Input
                                    className="pl-8"
                                    placeholder="e.g. Pune, Mumbai"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label>{t('severityLevel')}</Label>
                            <span className={`text-sm font-bold ${getSeverityColor(severity[0])}`}>
                                {getSeverityLabel(severity[0])} ({severity[0]})
                            </span>
                        </div>
                        <Slider
                            value={severity}
                            onValueChange={setSeverity}
                            max={5}
                            min={1}
                            step={1}
                            className="py-2"
                        />
                        <div className="flex justify-between text-xs text-gray-400 px-1">
                            <span>{t('mild')}</span>
                            <span>{t('critical')}</span>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label>{t('confidenceLevel')}</Label>
                            <span className="text-sm font-bold text-blue-600">
                                {confidence[0]}%
                            </span>
                        </div>
                        <Slider
                            value={confidence}
                            onValueChange={setConfidence}
                            max={100}
                            min={0}
                            step={5}
                            className="py-2"
                        />
                        <div className="flex justify-between text-xs text-gray-400 px-1">
                            <span>{t('unsure')}</span>
                            <span>{t('certain')}</span>
                        </div>
                    </div>

                    <div className="pt-2">
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                        />
                        <div className="relative">
                            {imagePreview ? (
                                <div className="relative h-40 w-full rounded-md overflow-hidden border">
                                    <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        className="absolute top-2 right-2 h-6 w-6 rounded-full"
                                        onClick={() => {
                                            setImagePreview(null);
                                            setImageFile(null);
                                        }}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ) : (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full border-dashed border-2 flex gap-2 items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-50 h-24"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <div className="flex flex-col items-center gap-1">
                                        <Upload className="w-6 h-6" />
                                        <span>{t('uploadPhoto')}</span>
                                    </div>
                                </Button>
                            )}
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="w-full bg-red-600 hover:bg-red-700 mt-2"
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {t('submittingReport')}
                            </>
                        ) : (
                            t('submitReport')
                        )}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
