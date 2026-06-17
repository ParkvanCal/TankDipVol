/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TankParameters, HeadType, resolveTankGeometry, calculateVolumeAtHeight } from '../utils/tankCalc';
import { Settings, Info, Square, Compass, ChevronDown, CheckSquare, HelpCircle, GitCommit } from 'lucide-react';

interface CalibratorFormProps {
  params: TankParameters;
  onChange: (newParams: TankParameters) => void;
}

export default function CalibratorForm({ params, onChange }: CalibratorFormProps) {
  
  const updateField = (key: keyof TankParameters, value: any) => {
    const updated = { ...params, [key]: value };

    // Self-adjust head depths if user selects standard head shapes
    if (key === 'headType') {
      const geom = resolveTankGeometry(updated);
      if (value === 'flat') {
        updated.customHeadDepth = 0;
      } else if (value === 'semi-elliptical') {
        updated.customHeadDepth = geom.internalDiameter * 0.25;
      } else if (value === 'torispherical') {
        updated.customHeadDepth = geom.internalDiameter * 0.12;
      } else if (value === 'hemispherical') {
        updated.customHeadDepth = geom.internalDiameter / 2;
      }
    }

    onChange(updated);
  };

  const handleDimensionValueChange = (val: number) => {
    // Readjust customHeadDepth if it depends on diameter and headType is a standard type
    const updated = { ...params, dimensionValue: val };
    const geom = resolveTankGeometry(updated);
    if (params.headType === 'semi-elliptical') {
      updated.customHeadDepth = geom.internalDiameter * 0.25;
    } else if (params.headType === 'torispherical') {
      updated.customHeadDepth = geom.internalDiameter * 0.12;
    } else if (params.headType === 'hemispherical') {
      updated.customHeadDepth = geom.internalDiameter / 2;
    }
    onChange(updated);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="calibration-settings-card">
      {/* Settings Header */}
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-150 flex items-center gap-3">
        <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800 text-sm md:text-base">Tank Dimension Specifications</h3>
          <p className="text-xs text-slate-500">Provide shell and head attributes in millimeter (mm) metrics</p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        
        {/* Orientation Toggles */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-2.5">
            1. Tank Mounting Orientation
          </label>
          <div className="grid grid-cols-2 gap-3" id="orientation-setting">
            <button
              type="button"
              onClick={() => updateField('orientation', 'horizontal')}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 border rounded-xl font-medium transition text-sm ${
                params.orientation === 'horizontal'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/10'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${params.orientation === 'horizontal' ? 'bg-indigo-600' : 'bg-slate-300'}`}></span>
              Horizontal Cylinder
            </button>
            <button
              type="button"
              onClick={() => updateField('orientation', 'vertical')}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 border rounded-xl font-medium transition text-sm ${
                params.orientation === 'vertical'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/10'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${params.orientation === 'vertical' ? 'bg-indigo-600' : 'bg-slate-300'}`}></span>
              Vertical Cylinder
            </button>
          </div>
        </div>

        {/* Outer Dimension Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono">
                2. Width Measurement Type
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateField('diameterType', 'diameter')}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded transition ${
                    params.diameterType === 'diameter' ? 'bg-indigo-100 text-indigo-700 font-bold' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  Diameter
                </button>
                <button
                  type="button"
                  onClick={() => updateField('diameterType', 'circumference')}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded transition ${
                    params.diameterType === 'circumference' ? 'bg-indigo-100 text-indigo-700 font-bold' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  Circumference
                </button>
              </div>
            </div>

            <div className="relative">
              <input
                type="number"
                min="10"
                value={params.dimensionValue}
                onChange={(e) => handleDimensionValueChange(Math.max(10, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-12"
                id="tank-dimension-input"
              />
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 text-xs font-mono">
                mm
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              Provide the external diameter or total circular circumference.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-1.5">
              3. Shell Wall Thickness
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.1"
                value={params.shellThickness}
                onChange={(e) => updateField('shellThickness', Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-12"
                id="tank-thickness-input"
              />
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 text-xs font-mono">
                mm
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              Deducted from outer bounds to get internal volume accurately.
            </p>
          </div>
        </div>

        {/* Straight Length and Head Profile Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-1.5">
              4. Straight Section Length (L)
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                value={params.barrelLength}
                onChange={(e) => updateField('barrelLength', Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-12"
                id="tank-length-input"
              />
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 text-xs font-mono">
                mm
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              Middle cylindrical section barrel length (tangent-to-tangent).
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide font-mono mb-1.5">
              5. End Dishe / Cap Shape
            </label>
            <div className="relative">
              <select
                value={params.headType}
                onChange={(e) => updateField('headType', e.target.value as HeadType)}
                className="w-full appearance-none px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-10"
                id="tank-head-shape-select"
              >
                <option value="flat">Flat Ends (Simplistic, 0 depth)</option>
                <option value="semi-elliptical">Semi-Elliptical ASME 2:1 (depth = 0.25 D)</option>
                <option value="torispherical">Torispherical Standard (depth = 0.12 D)</option>
                <option value="hemispherical">Hemispherical (depth = Radius R)</option>
                <option value="custom">Custom Dished Cap Profile (Define Depth)</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-sans">
              Industrial capped heads affect non-linear volume curves severely.
            </p>
          </div>
        </div>

        {/* Custom Dished Depth Input (Visible only if Custom Head is selected) */}
        {params.headType === 'custom' && (
          <div className="pt-2 border-t border-slate-100 p-4 bg-slate-50 rounded-xl animate-fadeIn" id="custom-head-depth-setting">
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide font-mono mb-1.5">
              Define Custom Depth per End Cap
            </label>
            <div className="relative max-w-xs">
              <input
                type="number"
                min="0"
                value={params.customHeadDepth}
                onChange={(e) => updateField('customHeadDepth', Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 border border-slate-300 bg-white rounded-xl text-sm font-bold font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-12"
                id="tank-custom-head-depth-input"
              />
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 text-xs font-mono">
                mm
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
              Define the exact distance from the head tangent straight line to the extreme crown outer center in millimeters.
            </p>
          </div>
        )}

        {/* Vertical Toggles (Bottom / Top Cap Activation) */}
        {params.orientation === 'vertical' && (
          <div className="pt-4 border-t border-slate-100 space-y-3 p-4 bg-indigo-50/20 rounded-xl" id="vertical-head-toggles">
            <span className="block text-xs font-bold text-slate-600 uppercase tracking-wide font-mono mb-1">
              Vertical Tank-specific Caps
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateField('hasBottomHead', !params.hasBottomHead)}
                className={`flex items-center gap-3 p-3 rounded-xl border text-sm transition font-medium ${
                  params.hasBottomHead 
                    ? 'bg-white border-indigo-200 text-indigo-800 shadow-2xs' 
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${params.hasBottomHead ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-400'}`}>
                  {params.hasBottomHead ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                </div>
                <div>
                  <span className="block text-left text-xs font-bold font-mono">Bottom Head Dished</span>
                  <span className="block text-left text-[11px] text-slate-400">Allows ellipsoidal floor</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => updateField('hasTopHead', !params.hasTopHead)}
                className={`flex items-center gap-3 p-3 rounded-xl border text-sm transition font-medium ${
                  params.hasTopHead 
                    ? 'bg-white border-indigo-200 text-indigo-800 shadow-2xs' 
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${params.hasTopHead ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-400'}`}>
                  {params.hasTopHead ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                </div>
                <div>
                  <span className="block text-left text-xs font-bold font-mono">Top Head Dished</span>
                  <span className="block text-left text-[11px] text-slate-400">Allows domed roof cap</span>
                </div>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
