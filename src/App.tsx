/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TankParameters, resolveTankGeometry } from './utils/tankCalc';
import TankVisualizer from './components/TankVisualizer';
import CalibratorForm from './components/CalibratorForm';
import TableExporter from './components/TableExporter';
import CalibrationChart from './components/CalibrationChart';
import { Layout, Award, Compass, HelpCircle, Layers, ShieldCheck, Database } from 'lucide-react';

export default function App() {
  // Production-grade initial tank state metrics (Standard 15,000 Liter industrial horizontal storage tank)
  const [params, setParams] = useState<TankParameters>({
    orientation: 'horizontal',
    diameterType: 'diameter',
    dimensionValue: 2000, // 2 meters diameter
    shellThickness: 10,  // 10mm wall thickness
    barrelLength: 4000,  // 4 meters straight cylinder length
    headType: 'semi-elliptical',
    customHeadDepth: 500, // 2:1 ASME ratio suggested (2000 * 0.25)
    hasBottomHead: true,
    hasTopHead: true,
  });

  const geom = resolveTankGeometry(params);
  const [currentHeightMm, setCurrentHeightMm] = useState<number>(1000); // Start at half full

  // Stay within maximum dip height bound when user alters dimensions
  useEffect(() => {
    if (currentHeightMm > geom.maxDipHeight) {
      setCurrentHeightMm(Math.round(geom.maxDipHeight / 2));
    }
  }, [params, geom.maxDipHeight, currentHeightMm]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 pb-16">
      
      {/* Branding Header Area */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs" id="app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-600/10">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 tracking-tight text-base block font-sans">
                FluidGauge™
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                Tank Calibration & Dip Master
              </span>
            </div>
          </div>
          
          <div className="hidden sm:flex items-center gap-6 text-xs text-slate-500 font-medium">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Metrology Compliant Formulas</span>
            </div>
            <span className="text-slate-200">|</span>
            <div className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-mono font-bold text-slate-600 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-indigo-600" />
              v3.2 INDUSTRIAL SPEC
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* Core Description Lead Block */}
        <div className="mb-8" id="lead-description-block">
          <h1 className="text-2xl md:text-3.5xl font-extrabold text-slate-900 tracking-tight leading-none">
            Cylindrical Tank Dip & Volume Calibrator
          </h1>
          <p className="mt-2.5 text-slate-500 text-sm md:text-base max-w-3xl leading-relaxed">
            Generate precise lookup charts, calculate fluid level measurements, and print high-fidelity CSV tables for fuel tanks, industrial chemical vessels, or water storage tanks. Accurately factors horizontal/vertical orientation, shell thickness, and curved dished ends.
          </p>
        </div>

        {/* Dashboard Panels Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Hand: Specifications and Geometry Input Forms */}
          <div className="lg:col-span-5 space-y-8">
            <CalibratorForm
              params={params}
              onChange={setParams}
            />
            
            {/* Quick Informational CAD Card */}
            <div className="bg-slate-900 text-slate-300 p-5 rounded-2xl shadow-md border border-slate-800 space-y-3.5">
              <span className="text-xs font-bold font-mono tracking-wider text-indigo-400 uppercase flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                Mathematic Standards Applied
              </span>
              <div className="text-xs leading-relaxed space-y-2.5 font-mono text-slate-300">
                <p>
                  <strong className="text-white">Cylinder Segment Area:</strong> Calculates true circular integration limits based on trigonometry angle arccos((R - H) / R).
                </p>
                <p>
                  <strong className="text-white">Dished Heads Integration:</strong> For horizontal vessels, ends are modeled as exact rotational ellipsoids. Volumetric layers are scaled by ratio K / R across standard semi-elliptical caps.
                </p>
                <p>
                  <strong className="text-white">Orientation Correction:</strong> Vertical orientation calculates segments separately (bottom cap, shell cylinder, and top cap) of depth K.
                </p>
              </div>
            </div>
          </div>

          {/* Right Hand: 3D-styled SVG Visualizer, Curve Solver, and lookup tables */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* 1. Dynamic Interactive Visualizer with sliders */}
            <TankVisualizer
              params={params}
              currentHeightMm={currentHeightMm}
              onHeightChange={setCurrentHeightMm}
            />

            {/* 2. Interactive curve & interpolation solver */}
            <CalibrationChart
              params={params}
              currentHeightMm={currentHeightMm}
              onSelectHeightMm={setCurrentHeightMm}
            />

            {/* 3. Detailed Data Table lookups & CSV Download */}
            <TableExporter
              params={params}
              currentHeightMm={currentHeightMm}
              onSelectHeightMm={setCurrentHeightMm}
            />

          </div>

        </div>

      </main>

      {/* Footer system credit line */}
      <footer className="mt-20 border-t border-slate-200 pt-8" id="footer-system-credit">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-400 font-mono space-y-1">
          <p>© 2026 FluidGauge™ Instruments. All rights reserved.</p>
          <p>Designed for chemical, agricultural, defense, and maritime logistics operations globally.</p>
        </div>
      </footer>

    </div>
  );
}
