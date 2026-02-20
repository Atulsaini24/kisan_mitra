/**
 * Treatment Cost Calculator Component
 * Calculates medicine quantities and costs based on field size
 */

import { useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TreatmentAdvice } from '@/types';

interface CostCalculatorProps {
    treatment: TreatmentAdvice;
    onClose: () => void;
}

export const CostCalculator = ({ treatment, onClose }: CostCalculatorProps) => {
    const [fieldSize, setFieldSize] = useState<number>(1);
    const [unit, setUnit] = useState<'acres' | 'hectares'>('acres');

    // Convert to acres for calculation (1 hectare = 2.47 acres)
    const fieldSizeInAcres = unit === 'hectares' ? fieldSize * 2.47 : fieldSize;

    // Calculate quantities and costs
    const calculateMedicineCost = (medicine: any) => {
        // Extract dosage number (e.g., "2-2.5 kg/ha" -> 2.25 average)
        const dosageMatch = medicine.dosage.match(/(\d+\.?\d*)-?(\d+\.?\d*)?/);
        if (!dosageMatch) return { quantity: 0, cost: 0, unit: 'kg' };

        const dosageMin = parseFloat(dosageMatch[1]);
        const dosageMax = dosageMatch[2] ? parseFloat(dosageMatch[2]) : dosageMin;
        const avgDosage = (dosageMin + dosageMax) / 2;

        // Dosage is usually per hectare, convert field size to hectares
        const fieldSizeInHectares = fieldSizeInAcres / 2.47;
        const quantity = avgDosage * fieldSizeInHectares;
        const cost = (quantity / avgDosage) * medicine.price_inr;

        return {
            quantity: quantity.toFixed(2),
            cost: Math.round(cost),
            unit: medicine.dosage.includes('kg') ? 'kg' : 'L'
        };
    };

    const chemicalCosts = treatment.medicines.map(med => ({
        ...med,
        ...calculateMedicineCost(med)
    }));

    const organicCosts = treatment.organic.map(med => ({
        ...med,
        ...calculateMedicineCost(med)
    }));

    const totalChemicalCost = chemicalCosts.reduce((sum, med) => sum + med.cost, 0);
    const totalOrganicCost = organicCosts.reduce((sum, med) => sum + med.cost, 0);

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6 rounded-t-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Calculator className="h-8 w-8" />
                        <div>
                            <h2 className="text-2xl font-bold">Treatment Cost Calculator</h2>
                            <p className="text-purple-100 text-sm">Calculate medicine quantities and costs for your field</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="hover:bg-purple-800 rounded-full p-2 transition-colors"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Field Size Input */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border-2 border-blue-200 dark:border-blue-700">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Field Size</h3>
                        <div className="flex gap-4 items-end">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Enter your field size
                                </label>
                                <input
                                    type="number"
                                    min="0.1"
                                    step="0.1"
                                    value={fieldSize}
                                    onChange={(e) => setFieldSize(parseFloat(e.target.value) || 0)}
                                    className="w-full px-4 py-3 text-lg border-2 border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => setUnit('acres')}
                                    className={`px-6 py-3 ${unit === 'acres'
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-300'
                                        }`}
                                >
                                    Acres
                                </Button>
                                <Button
                                    onClick={() => setUnit('hectares')}
                                    className={`px-6 py-3 ${unit === 'hectares'
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-300'
                                        }`}
                                >
                                    Hectares
                                </Button>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                            {fieldSize} {unit} = {fieldSizeInAcres.toFixed(2)} acres = {(fieldSizeInAcres / 2.47).toFixed(2)} hectares
                        </p>
                    </div>

                    {/* Chemical Medicines */}
                    {chemicalCosts.length > 0 && (
                        <div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                💊 Chemical Medicines
                            </h3>
                            <div className="space-y-3">
                                {chemicalCosts.map((med, idx) => (
                                    <div
                                        key={idx}
                                        className="bg-white dark:bg-gray-700 rounded-lg border-2 border-gray-200 dark:border-gray-600 p-4"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h4 className="font-bold text-gray-900 dark:text-white">{med.name}</h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">{med.brand}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                                    ₹{med.cost.toLocaleString()}
                                                </p>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {med.quantity} {med.unit}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-4 text-sm">
                                            <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-3 py-1 rounded-full">
                                                Dosage: {med.dosage}
                                            </span>
                                            <span className="bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-gray-300 px-3 py-1 rounded-full">
                                                Unit Price: ₹{med.price_inr}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 bg-blue-600 text-white rounded-lg p-4 flex justify-between items-center">
                                <span className="text-lg font-semibold">Total Chemical Cost:</span>
                                <span className="text-3xl font-bold">₹{totalChemicalCost.toLocaleString()}</span>
                            </div>
                        </div>
                    )}

                    {/* Organic Alternatives */}
                    {organicCosts.length > 0 && (
                        <div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                🌿 Organic Alternatives
                            </h3>
                            <div className="space-y-3">
                                {organicCosts.map((med, idx) => (
                                    <div
                                        key={idx}
                                        className="bg-white dark:bg-gray-700 rounded-lg border-2 border-green-200 dark:border-green-600 p-4"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h4 className="font-bold text-gray-900 dark:text-white">{med.name}</h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">{med.brand}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                                                    ₹{med.cost.toLocaleString()}
                                                </p>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {med.quantity} {med.unit}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-4 text-sm">
                                            <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-3 py-1 rounded-full">
                                                Dosage: {med.dosage}
                                            </span>
                                            <span className="bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-gray-300 px-3 py-1 rounded-full">
                                                Unit Price: ₹{med.price_inr}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 bg-green-600 text-white rounded-lg p-4 flex justify-between items-center">
                                <span className="text-lg font-semibold">Total Organic Cost:</span>
                                <span className="text-3xl font-bold">₹{totalOrganicCost.toLocaleString()}</span>
                            </div>
                        </div>
                    )}

                    {/* Cost Comparison */}
                    {chemicalCosts.length > 0 && organicCosts.length > 0 && (
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-6 border-2 border-purple-200 dark:border-purple-700">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">💰 Cost Comparison</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="text-center">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Chemical</p>
                                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                        ₹{totalChemicalCost.toLocaleString()}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-500">
                                        ₹{Math.round(totalChemicalCost / fieldSizeInAcres)}/acre
                                    </p>
                                </div>
                                <div className="text-center">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Organic</p>
                                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                                        ₹{totalOrganicCost.toLocaleString()}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-500">
                                        ₹{Math.round(totalOrganicCost / fieldSizeInAcres)}/acre
                                    </p>
                                </div>
                            </div>
                            {totalOrganicCost < totalChemicalCost && (
                                <p className="mt-4 text-center text-green-700 dark:text-green-300 font-semibold">
                                    💚 Save ₹{(totalChemicalCost - totalOrganicCost).toLocaleString()} by choosing organic!
                                </p>
                            )}
                        </div>
                    )}

                    {/* Note */}
                    <div className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-lg p-4">
                        <p className="text-sm text-amber-900 dark:text-amber-200">
                            <strong>📝 Note:</strong> Costs are estimates based on average dosages and current prices. Actual requirements may vary based on disease severity, soil conditions, and local recommendations. Consult with agricultural experts for precise quantities.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
