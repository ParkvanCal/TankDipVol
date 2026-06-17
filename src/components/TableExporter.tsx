/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TankParameters, generateVolumeCalibrationChart, generateHeightCalibrationChart, convertToCSV, calculateTotalCapacity } from '../utils/tankCalc';
import { Download, Table, Ruler, Search, ArrowUpRight, Scale, Layers } from 'lucide-react';

interface TableExporterProps {
  params: TankParameters;
  currentHeightMm: number;
  onSelectHeightMm: (heightMm: number) => void;
}

export default function TableExporter({ params, currentHeightMm, onSelectHeightMm }: TableExporterProps) {
  const [activeTab, setActiveTab] = useState<'volume' | 'height'>('volume');
  
  // Custom steps customizable in the UI for premium flexibility!
  const [volumeStepLiters, setVolumeStepLiters] = useState<number>(100);
  const [heightStepMm, setHeightStepMm] = useState<number>(50);

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>('');

  const totalCap = calculateTotalCapacity(params);

  // Generate dataset based on active mode
  const volumeData = generateVolumeCalibrationChart(params, volumeStepLiters);
  const heightData = generateHeightCalibrationChart(params, heightStepMm);

  // Handle download of CSV
  const handleDownloadCSV = () => {
    let csvContent = '';
    let filename = '';

    if (activeTab === 'volume') {
      const formattedHeaders = ['Step Volume (Liters)', 'Required Dip Height (mm)', 'Percentage Full (%)'];
      const mappedData = volumeData.map((row) => ({
        vol: row.volumeLiters,
        height: row.dipHeightMm,
        pct: row.percentFull,
      }));
      csvContent = convertToCSV(mappedData, formattedHeaders);
      filename = `tank_calibration_${volumeStepLiters}L_increments.csv`;
    } else {
      const formattedHeaders = ['Dip Height (mm)', 'Volume (Liters)', 'Percentage Full (%)'];
      const mappedData = heightData.map((row) => ({
        height: row.dipHeightMm,
        vol: row.volumeLiters,
        pct: row.percentFull,
      }));
      csvContent = convertToCSV(mappedData, formattedHeaders);
      filename = `tank_calibration_${heightStepMm}mm_dip_increments.csv`;
    }

    // Trigger browser download safely without iframe issues
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter lists based on search
  const filteredVolumeData = volumeData.filter((row) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      row.volumeLiters.toString().includes(query) ||
      row.dipHeightMm.toFixed(1).includes(query) ||
      row.percentFull.toFixed(1).includes(query)
    );
  });

  const filteredHeightData = heightData.filter((row) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      row.dipHeightMm.toString().includes(query) ||
      row.volumeLiters.toFixed(1).includes(query) ||
      row.percentFull.toFixed(1).includes(query)
    );
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="chart-tables-card">
      
      {/* Tab Selectors */}
      <div className="border-b border-slate-150 bg-slate-50 p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        
        {/* Toggle Buttons */}
        <div className="flex bg-slate-200 p-1 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('volume')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'volume'
                ? 'bg-white text-slate-800 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            id="vol-inc-tab-trigger"
          >
            <Table className="w-3.5 h-3.5" />
            100L / Vol Increments
          </button>
          <button
            onClick={() => setActiveTab('height')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'height'
                ? 'bg-white text-slate-800 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            id="height-inc-tab-trigger"
          >
            <Ruler className="w-3.5 h-3.5" />
            Dipstick mm Increments
          </button>
        </div>

        {/* Action Buttons & Step Inputs */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
          
          {/* Custom Step Inputs */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
            {activeTab === 'volume' ? (
              <>
                <span className="text-slate-400 font-mono font-bold">Step:</span>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  value={volumeStepLiters}
                  onChange={(e) => setVolumeStepLiters(Math.max(10, Number(e.target.value)))}
                  className="w-14 font-semibold font-mono text-center text-slate-700 bg-transparent focus:outline-none"
                  title="Customize volume increment (Liters)"
                />
                <span className="text-slate-400 font-mono">L</span>
              </>
            ) : (
              <>
                <span className="text-slate-400 font-mono font-bold">Step:</span>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={heightStepMm}
                  onChange={(e) => setHeightStepMm(Math.max(1, Number(e.target.value)))}
                  className="w-12 font-semibold font-mono text-center text-slate-700 bg-transparent focus:outline-none"
                  title="Customize height increment (mm)"
                />
                <span className="text-slate-400 font-mono">mm</span>
              </>
            )}
          </div>

          <button
            onClick={handleDownloadCSV}
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs cursor-pointer"
            id="btn-export-csv"
          >
            <Download className="w-4 h-4" />
            EXPORT CSV
          </button>
        </div>

      </div>

      {/* Control Tools Bar */}
      <div className="px-6 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search lookup value..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/50"
            id="table-search-box"
          />
        </div>
        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 justify-end w-full sm:w-auto">
          <span>Target steps:</span>
          <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
            {activeTab === 'volume' ? filteredVolumeData.length : filteredHeightData.length} records
          </span>
        </div>
      </div>

      {/* Lookup Table Display */}
      <div className="overflow-x-auto max-h-[400px] overflow-y-auto" id="calibration-scroll-container">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider font-mono border-b border-slate-150 sticky top-0 z-10">
              <th className="py-3 px-6">Status / Row</th>
              {activeTab === 'volume' ? (
                <>
                  <th className="py-3 px-6">Fluid Volume (Liters)</th>
                  <th className="py-3 px-6">Required Dip Height (mm)</th>
                </>
              ) : (
                <>
                  <th className="py-3 px-6">Dipstick Level (mm)</th>
                  <th className="py-3 px-6">Calculated Volume (Liters)</th>
                </>
              )}
              <th className="py-3 px-6">% Full</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs font-mono">
            {activeTab === 'volume' ? (
              filteredVolumeData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 font-sans">
                    No calibrations match your filter.
                  </td>
                </tr>
              ) : (
                filteredVolumeData.map((row, index) => {
                  const isCurrent = Math.abs(currentHeightMm - row.dipHeightMm) < 5;
                  return (
                    <tr
                      key={index}
                      className={`hover:bg-slate-50 transition ${
                        isCurrent ? 'bg-cyan-50/40 text-cyan-900 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      <td className="py-2.5 px-6 font-sans flex items-center gap-1.5 text-slate-400">
                        {index === 0 && <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-bold rounded">EMPTY</span>}
                        {index === volumeData.length - 1 && <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold rounded">FULL</span>}
                        {index !== 0 && index !== volumeData.length - 1 && <span className="text-[10px]">Step {index}</span>}
                      </td>
                      <td className="py-2.5 px-6 font-bold text-slate-700">
                        {row.volumeLiters.toLocaleString()} L
                      </td>
                      <td className="py-2.5 px-6 text-indigo-700 font-bold">
                        {row.dipHeightMm.toFixed(1)} mm
                      </td>
                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden hidden sm:block">
                            <div className="bg-cyan-600 h-full" style={{ width: `${row.percentFull}%` }}></div>
                          </div>
                          <span>{row.percentFull.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-6 text-right">
                        <button
                          onClick={() => onSelectHeightMm(Number(row.dipHeightMm.toFixed(1)))}
                          className="px-2 py-1 bg-slate-100 hover:bg-cyan-100 hover:text-cyan-800 rounded text-[10px] text-slate-500 transition font-sans font-bold flex items-center outline-none ml-auto"
                        >
                          Select <ArrowUpRight className="w-3 h-3 ml-0.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )
            ) : (
              filteredHeightData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 font-sans">
                    No calibrations match your filter.
                  </td>
                </tr>
              ) : (
                filteredHeightData.map((row, index) => {
                  const isCurrent = Math.abs(currentHeightMm - row.dipHeightMm) < 2;
                  return (
                    <tr
                      key={index}
                      className={`hover:bg-slate-50 transition ${
                        isCurrent ? 'bg-cyan-50/40 text-cyan-900 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      <td className="py-2.5 px-6 font-sans flex items-center gap-1.5 text-slate-400">
                        {index === 0 && <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-bold rounded">GROUND</span>}
                        {index === heightData.length - 1 && <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold rounded">CEILING</span>}
                        {index !== 0 && index !== heightData.length - 1 && <span className="text-[10px]">Mark {row.dipHeightMm}mm</span>}
                      </td>
                      <td className="py-2.5 px-6 text-indigo-700 font-bold">
                        {row.dipHeightMm} mm
                      </td>
                      <td className="py-2.5 px-6 font-bold text-slate-700">
                        {row.volumeLiters.toLocaleString(undefined, { maximumFractionDigits: 1 })} L
                      </td>
                      <td className="py-2.5 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden hidden sm:block">
                            <div className="bg-cyan-600 h-full" style={{ width: `${row.percentFull}%` }}></div>
                          </div>
                          <span>{row.percentFull.toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-6 text-right">
                        <button
                          onClick={() => onSelectHeightMm(row.dipHeightMm)}
                          className="px-2 py-1 bg-slate-100 hover:bg-cyan-100 hover:text-cyan-800 rounded text-[10px] text-slate-500 transition font-sans font-bold flex items-center outline-none ml-auto"
                        >
                          Select <ArrowUpRight className="w-3 h-3 ml-0.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )
            )}
          </tbody>
        </table>
      </div>

      {/* Helpful calibration advice footnote */}
      <div className="bg-slate-50 border-t border-slate-150 p-4 flex gap-3 text-xs text-slate-500">
        <div className="p-1 bg-white border border-slate-200 rounded-lg text-slate-400 max-h-fit">
          <Layers className="w-5 h-5 text-indigo-600" />
        </div>
        <div>
          <span className="font-semibold block text-slate-700 mb-0.5">Metrology Calibration Insight</span>
          If using a mechanical dipstick tape, clean and dry the tape before each reading. Lower the plumb bob slowly until it barely touches the bottom floor to secure precise volumetric readings according to the {activeTab === 'volume' ? 'volume lookup step' : 'height increments'} table above.
        </div>
      </div>

    </div>
  );
}
