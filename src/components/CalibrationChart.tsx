/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TankParameters, resolveTankGeometry, calculateVolumeAtHeight, solveHeightForVolume, calculateTotalCapacity } from '../utils/tankCalc';
import { Sparkles, Calculator, HelpCircle, TrendingUp, TrendingDown } from 'lucide-react';

interface CalibrationChartProps {
  params: TankParameters;
  currentHeightMm: number;
  onSelectHeightMm: (heightMm: number) => void;
}

export default function CalibrationChart({ params, currentHeightMm, onSelectHeightMm }: CalibrationChartProps) {
  const geom = resolveTankGeometry(params);
  const totalCapacity = calculateTotalCapacity(params);

  // Quick Solver Local States
  const [solverHeightInput, setSolverHeightInput] = useState<string>('');
  const [solverVolumeInput, setSolverVolumeInput] = useState<string>('');
  const [solverResultHeight, setSolverResultHeight] = useState<number | null>(null);
  const [solverResultVolume, setSolverResultVolume] = useState<number | null>(null);

  // Solver triggers
  const executeHeightSolver = () => {
    const mm = parseFloat(solverHeightInput);
    if (!isNaN(mm) && mm >= 0 && mm <= geom.maxDipHeight) {
      const vol = calculateVolumeAtHeight(mm, params);
      setSolverResultVolume(vol);
    } else {
      setSolverResultVolume(null);
    }
  };

  const executeVolumeSolver = () => {
    const ltr = parseFloat(solverVolumeInput);
    if (!isNaN(ltr) && ltr >= 0 && ltr <= totalCapacity) {
      const h = solveHeightForVolume(ltr, params);
      setSolverResultHeight(h);
    } else {
      setSolverResultHeight(null);
    }
  };

  // SVG Chart Setup
  // We want to draw a curve from h=0 to h=maxDipHeight
  // X axis: Height (0 to maxDipHeight)
  // Y axis: Volume (0 to totalCapacity)
  const padding = 45;
  const width = 450;
  const height = 180;

  const plotPoints: string[] = [];
  const numSteps = 50;
  for (let i = 0; i <= numSteps; i++) {
    const stepH = (geom.maxDipHeight * i) / numSteps;
    const stepV = calculateVolumeAtHeight(stepH, params);

    // Map to SVG coordinates:
    // X goes from padding to width - padding
    // Y goes from height - padding (at bottom, V=0) to padding (at top, V=totalCapacity)
    const x = padding + ((width - 2 * padding) * stepH) / geom.maxDipHeight;
    const y = height - padding - ((height - 2 * padding) * stepV) / (totalCapacity || 1);
    plotPoints.push(`${x},${y}`);
  }

  // Current selected point map
  const activeX = padding + ((width - 2 * padding) * currentHeightMm) / geom.maxDipHeight;
  const activeY = height - padding - ((height - 2 * padding) * calculateVolumeAtHeight(currentHeightMm, params)) / (totalCapacity || 1);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="calibration-chart-card">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-150 flex items-center gap-3">
        <div className="p-2 bg-purple-50 text-purple-700 rounded-lg">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800 text-sm md:text-base">Calibration Curve & Solver</h3>
          <p className="text-xs text-slate-500">Track rate of volumetric changes and calculate precise coordinate points</p>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* SVG Curve Plot */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <span className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-2">
            Volumetric Filling Curve (V vs H)
          </span>
          <div className="bg-slate-50 border border-slate-150 rounded-xl p-3 flex items-center justify-center relative shadow-inner">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
            >
              {/* Grids */}
              <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#cbd5e1" strokeWidth="1.5" />

              {/* Horizontal Help grid lines */}
              <line x1={padding} y1={padding + (height - 2 * padding) / 2} x2={width - padding} y2={padding + (height - 2 * padding) / 2} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="2,2" />
              <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3,3" />

              {/* Vertical Help grid lines */}
              <line x1={padding + (width - 2 * padding) / 2} y1={padding} x2={padding + (width - 2 * padding) / 2} y2={height - padding} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="2,2" />
              <line x1={width - padding} y1={padding} x2={width - padding} y2={height - padding} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3,3" />

              {/* Axis Labels */}
              <text x={width / 2} y={height - 6} textAnchor="middle" className="text-[9px] font-mono fill-slate-400">
                LDT / Dip Height (mm)
              </text>
              <text x="8" y={height / 2} textAnchor="middle" className="text-[9px] font-mono fill-slate-400 rotate-270" style={{ transform: 'rotate(-90deg)', transformOrigin: '8px 90px' }}>
                Volume (Liters)
              </text>

              {/* Ticks & Values */}
              <text x={padding} y={height - padding + 12} textAnchor="middle" className="text-[8px] font-mono fill-slate-400">0</text>
              <text x={width - padding} y={height - padding + 12} textAnchor="middle" className="text-[8px] font-mono fill-slate-500 font-semibold">{geom.maxDipHeight.toFixed(0)}</text>
              <text x={padding - 5} y={height - padding + 3} textAnchor="end" className="text-[8px] font-mono fill-slate-400">0 L</text>
              <text x={padding - 5} y={padding + 3} textAnchor="end" className="text-[8px] font-mono fill-slate-500 font-semibold">{(totalCapacity).toFixed(0)}L</text>

              {/* Curve Line */}
              <polyline
                fill="none"
                stroke="rgb(99, 102, 241)"
                strokeWidth="2.5"
                points={plotPoints.join(' ')}
              />

              {/* Floating tracking crosshair */}
              {currentHeightMm > 0 && (
                <g>
                  <line x1={padding} y1={activeY} x2={activeX} y2={activeY} stroke="rgba(14, 116, 144, 0.3)" strokeWidth="1" strokeDasharray="2,2" />
                  <line x1={activeX} y1={activeY} x2={activeX} y2={height - padding} stroke="rgba(14, 116, 144, 0.3)" strokeWidth="1" strokeDasharray="2,2" />
                  
                  {/* Glowing tracking dot */}
                  <circle cx={activeX} cy={activeY} r="6" fill="rgba(6, 182, 212, 0.4)" stroke="rgb(6, 182, 212)" strokeWidth="1.5" />
                  <circle cx={activeX} cy={activeY} r="2" fill="white" />
                </g>
              )}
            </svg>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 text-center italic leading-tight">
            Observe how volume accumulates non-linearly. The rate of level change (dip depth) decelerates near the center heights of horizontal vessels.
          </p>
        </div>

        {/* Solver tools */}
        <div className="lg:col-span-5 flex flex-col justify-start">
          <span className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-2">
            Metrology Search & Double-Solvers
          </span>
          
          <div className="space-y-4 bg-slate-50 border border-slate-150 p-4 rounded-xl shadow-2xs">
            
            {/* Solver: Predict volume for custom Dip Height */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase font-mono mb-1.5 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-indigo-500" />
                Solve Volume at precise height
              </label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="number"
                    placeholder={`e.g., ${(geom.maxDipHeight/3).toFixed(0)}`}
                    value={solverHeightInput}
                    onChange={(e) => setSolverHeightInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700"
                  />
                  <span className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-[9px] text-slate-400 font-mono">mm</span>
                </div>
                <button
                  type="button"
                  onClick={executeHeightSolver}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer min-w-[65px]"
                >
                  SOLVE
                </button>
              </div>

              {solverResultVolume !== null && (
                <div className="mt-2 text-xs font-mono p-2 bg-emerald-50 rounded-lg text-emerald-800 border border-emerald-100 flex items-center justify-between">
                  <span>Liquid contents:</span>
                  <span className="font-bold">
                    {solverResultVolume.toFixed(2)} Liters
                  </span>
                  <button
                    onClick={() => {
                      const val = parseFloat(solverHeightInput);
                      if (!isNaN(val)) onSelectHeightMm(val);
                    }}
                    className="text-[9px] underline font-bold text-emerald-700 hover:text-emerald-900 ml-2"
                  >
                    Load Gauge
                  </button>
                </div>
              )}
            </div>

            {/* Solver: Predict Dip height for custom targeted Volume */}
            <div className="pt-3 border-t border-slate-200">
              <label className="block text-[10px] font-bold text-slate-500 uppercase font-mono mb-1.5 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-cyan-500" />
                Solve Height for target volume
              </label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="number"
                    placeholder={`e.g., ${(totalCapacity/2).toFixed(0)}`}
                    value={solverVolumeInput}
                    onChange={(e) => setSolverVolumeInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700"
                  />
                  <span className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-[9px] text-slate-400 font-mono">L</span>
                </div>
                <button
                  type="button"
                  onClick={executeVolumeSolver}
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer min-w-[65px]"
                >
                  SOLVE
                </button>
              </div>

              {solverResultHeight !== null && (
                <div className="mt-2 text-xs font-mono p-2 bg-emerald-50 rounded-lg text-emerald-800 border border-emerald-100 flex items-center justify-between">
                  <span>Required dipstick height:</span>
                  <span className="font-bold">
                    {solverResultHeight.toFixed(1)} mm
                  </span>
                  <button
                    onClick={() => onSelectHeightMm(Number(solverResultHeight.toFixed(1)))}
                    className="text-[9px] underline font-bold text-emerald-700 hover:text-emerald-900 ml-2"
                  >
                    Load Gauge
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
