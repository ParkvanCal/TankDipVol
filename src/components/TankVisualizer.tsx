/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { TankParameters, resolveTankGeometry, calculateVolumeAtHeight } from '../utils/tankCalc';
import { Eye, Info, Layers, RefreshCw } from 'lucide-react';

interface TankVisualizerProps {
  params: TankParameters;
  currentHeightMm: number;
  onHeightChange: (heightMm: number) => void;
}

export default function TankVisualizer({ params, currentHeightMm, onHeightChange }: TankVisualizerProps) {
  const geom = resolveTankGeometry(params);
  const {
    externalDiameter,
    internalDiameter,
    internalRadius,
    headDepth,
    activeBottomHeadDepth,
    activeTopHeadDepth,
    maxDipHeight,
  } = geom;
  const { barrelLength, shellThickness } = params;

  const currentVolLiters = calculateVolumeAtHeight(currentHeightMm, params);
  const totalVolLiters = calculateVolumeAtHeight(maxDipHeight, params);
  const percentFull = totalVolLiters > 0 ? (currentVolLiters / totalVolLiters) * 100 : 0;
  const currentVolGallons = currentVolLiters * 0.264172;

  // Track dragging on the SVG directly for an extremely premium CAD-like interaction feel!
  const sideSvgRef = useRef<SVGSVGElement>(null);
  const crossSvgRef = useRef<SVGSVGElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleSvgInteraction = (clientX: number, clientY: number, svgElement: SVGSVGElement | null, isVertical: boolean) => {
    if (!svgElement) return;
    const rect = svgElement.getBoundingClientRect();
    const y = clientY - rect.top; // pixel height from top
    const hRatio = Math.max(0, Math.min(1, 1 - y / rect.height)); // 0 at bottom, 1 at top
    
    // Convert ratio back to mm height
    const targetHeightMm = hRatio * maxDipHeight;
    onHeightChange(Number(targetHeightMm.toFixed(1)));
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>, isVertical: boolean) => {
    setIsDragging(true);
    handleSvgInteraction(e.clientX, e.clientY, e.currentTarget, isVertical);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>, isVertical: boolean) => {
    if (!isDragging) return;
    handleSvgInteraction(e.clientX, e.clientY, e.currentTarget, isVertical);
  };

  const handleGlobalMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, []);

  // Liquid color scheme
  const liquidColor = 'rgba(6, 182, 212, 0.45)'; // beautiful teal/cyan wave
  const liquidBorderColor = 'rgba(6, 182, 212, 0.9)';
  
  // Fill rates
  const fillPct = Math.min(100, Math.max(0, percentFull));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="tank-visualizer-card">
      {/* Visualizer Header */}
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-150 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-50 text-cyan-700 rounded-lg">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm md:text-base">Interactive Tank Modeler</h3>
            <p className="text-xs text-slate-500">Click & drag on diagrams to calibrate fluid level</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full text-slate-600 text-[11px] font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          REAL-TIME ENGINE
        </div>
      </div>

      {/* Main Display Grid */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* SVG Drawing Column */}
        <div className="md:col-span-7 flex flex-col items-center justify-center bg-slate-50 border border-slate-150 rounded-xl p-4 min-h-[340px] relative select-none">
          
          <div className="absolute top-3 left-3 text-[10px] font-mono font-bold text-slate-400 bg-white border border-slate-100 px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            LIVE CROSS-SECTION
          </div>

          {params.orientation === 'horizontal' ? (
            <div className="w-full flex flex-col sm:flex-row gap-6 items-center justify-around">
              
              {/* CROSS SECTION (CIRCLE) */}
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-slate-500 mb-2 font-mono">End Profile (Dint)</span>
                <svg
                  ref={crossSvgRef}
                  width="180"
                  height="180"
                  className="cursor-ns-resize overflow-visible hover:brightness-95 transition-all outline-dashed outline-transparent hover:outline-slate-200 rounded-full"
                  onMouseDown={(e) => handleMouseDown(e, false)}
                  onMouseMove={(e) => handleMouseMove(e, false)}
                  style={{ touchAction: 'none' }}
                >
                  {/* Grid / Reference Lines */}
                  <circle cx="90" cy="90" r="90" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1" />
                  <circle cx="90" cy="90" r="85" fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3,3" />
                  
                  {/* Ground Level */}
                  <line x1="-10" y1="175" x2="190" y2="175" stroke="#94a3b8" strokeWidth="2" strokeDasharray="2,2" />

                  {/* Outer Diameter Boundary */}
                  <circle cx="90" cy="90" r="80" fill="#f8fafc" stroke="#64748b" strokeWidth="3" id="outer-shell-circle" />
                  
                  {/* Inner Diameter Boundary */}
                  <circle cx="90" cy="90" r="74" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" id="inner-shell-circle" />

                  {/* Liquid Area in cross section */}
                  {fillPct > 0 && (
                    <g>
                      <clipPath id="circle-clip">
                        <circle cx="90" cy="90" r="74" />
                      </clipPath>
                      {/* Clip the liquid rectangle inside the inner diameter circle */}
                      <rect
                        x="10"
                        y={90 + 74 - (148 * fillPct) / 100}
                        width="160"
                        height={(148 * fillPct) / 100}
                        fill={liquidColor}
                        stroke={liquidBorderColor}
                        strokeWidth="1.5"
                        clipPath="url(#circle-clip)"
                        id="liquid-cross-sec"
                      />
                    </g>
                  )}

                  {/* Axis line */}
                  <line x1="90" y1="10" x2="90" y2="170" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2,2" />
                  
                  {/* Dip height level overlay indicator */}
                  <line
                    x1="15"
                    y1={90 + 74 - (148 * fillPct) / 100}
                    x2="165"
                    y2={90 + 74 - (148 * fillPct) / 100}
                    stroke={liquidBorderColor}
                    strokeWidth="2"
                  />

                  {/* Label Text for Radius */}
                  <text x="95" y="55" className="text-[10px] font-mono fill-slate-400">R = {internalRadius.toFixed(0)}mm</text>
                </svg>
              </div>

              {/* LONGITUDINAL SIDE VIEW */}
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-slate-500 mb-2 font-mono">Side Profile (Length)</span>
                <svg
                  ref={sideSvgRef}
                  width="220"
                  height="180"
                  className="cursor-ns-resize overflow-visible hover:brightness-95 transition-all outline-dashed outline-transparent hover:outline-slate-200 rounded-lg"
                  onMouseDown={(e) => handleMouseDown(e, false)}
                  onMouseMove={(e) => handleMouseMove(e, false)}
                  style={{ touchAction: 'none' }}
                >
                  {/* Tank dimensions for SVG:
                      Width goes from x=20 to x=200. Total width = 180.
                      If dished ends have depth K, we allocate a fraction of the width to K and remainder to L.
                      Let's design it proportionally. Maximum K ratio of total length gets maximum 30px on each side.
                      Let's set:
                      x_start = 45 (left barrel edge)
                      x_end = 175 (right barrel edge)
                      Barrel width = 130
                      Left dish end depth visual = min(30, (headDepth / (barrelLength || 1)) * 130 || 15)
                      Right dish end depth visual = same
                  */}
                  {(() => {
                    const visualBarrelW = 120;
                    const visualK = headDepth > 0 ? Math.min(25, Math.max(8, (headDepth / (barrelLength || 1)) * visualBarrelW)) : 0;
                    const leftX = 110 - visualBarrelW / 2;
                    const rightX = 110 + visualBarrelW / 2;
                    const topY = 90 - 55;
                    const botY = 90 + 55;
                    const tankH = 110;

                    // Liquid Height calculated visual
                    const liqY = botY - (tankH * fillPct) / 100;

                    // Generate SVG Paths for outer boundary
                    // Flat cap path vs dished cap path
                    let tankPath = '';
                    let liquidPath = '';

                    const leftHeadArc = visualK > 0 ? `A ${visualK} 55 0 0 1 ${leftX} ${botY}` : `L ${leftX} ${botY}`;
                    const rightHeadArc = visualK > 0 ? `A ${visualK} 55 0 0 1 ${rightX} ${topY}` : `L ${rightX} ${topY}`;
                    const leftHeadArcBack = visualK > 0 ? `A ${visualK} 55 0 0 1 ${leftX} ${topY}` : `L ${leftX} ${topY}`;
                    const rightHeadArcBack = visualK > 0 ? `A ${visualK} 55 0 0 1 ${rightX} ${botY}` : `L ${rightX} ${botY}`;

                    // Shell Boundary (Closed polygon)
                    // M LeftTop L RightTop [ArcRightDown] L LeftBottom [ArcLeftUp] Z
                    tankPath = `M ${leftX} ${topY} L ${rightX} ${topY} ${rightHeadArcBack} L ${leftX} ${botY} ${leftHeadArcBack} Z`;

                    return (
                      <g>
                        {/* Tank Shell Grounding Shadow */}
                        <ellipse cx="110" cy={botY + 5} rx={visualBarrelW/2 + visualK} ry="5" fill="#e2e8f0" />
                        
                        {/* Tank Background */}
                        <path d={tankPath} fill="#ffffff" stroke="#64748b" strokeWidth="3" />
                        
                        {/* Dotted straight-section lines showing barrel boundaries */}
                        <line x1={leftX} y1={topY} x2={leftX} y2={botY} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                        <line x1={rightX} y1={topY} x2={rightX} y2={botY} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />

                        {/* Liquid Layer inside tank */}
                        {fillPct > 0 && (
                          <g>
                            <clipPath id="side-clip">
                              <path d={tankPath} />
                            </clipPath>
                            {/* Fill liquid rectangle clipped by tank silhouette */}
                            <rect
                              x={leftX - visualK - 5}
                              y={liqY}
                              width={visualBarrelW + 2 * visualK + 10}
                              height={botY - liqY}
                              fill={liquidColor}
                              stroke={liquidBorderColor}
                              strokeWidth="1.5"
                              clipPath="url(#side-clip)"
                            />
                          </g>
                        )}

                        {/* Liquid Wave Ripple Marker */}
                        {fillPct > 0 && fillPct < 100 && (
                          <line x1={leftX - visualK} y1={liqY} x2={rightX + visualK} y2={liqY} stroke={liquidBorderColor} strokeWidth="1.5" />
                        )}

                        {/* Annotation labels */}
                        <text x="110" y={topY - 8} textAnchor="middle" className="text-[10px] font-mono fill-slate-500">
                          L = {barrelLength.toFixed(0)}mm
                        </text>
                        {headDepth > 0 && (
                          <text x={leftX - visualK/2} y={botY + 16} textAnchor="middle" className="text-[9px] font-mono fill-slate-400">
                            K={headDepth.toFixed(0)}
                          </text>
                        )}
                        {headDepth > 0 && (
                          <text x={rightX + visualK/2} y={botY + 16} textAnchor="middle" className="text-[9px] font-mono fill-slate-400">
                            K={headDepth.toFixed(0)}
                          </text>
                        )}
                      </g>
                    );
                  })()}
                </svg>
              </div>

            </div>
          ) : (
            // --- VERTICAL TANK FRONT VIEW ---
            <div className="w-full flex justify-center items-center">
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-slate-500 mb-2 font-mono">Vertical Calibration Profile</span>
                <svg
                  ref={sideSvgRef}
                  width="220"
                  height="220"
                  className="cursor-ns-resize overflow-visible hover:brightness-95 transition-all outline-dashed outline-transparent hover:outline-slate-200 rounded-lg"
                  onMouseDown={(e) => handleMouseDown(e, true)}
                  onMouseMove={(e) => handleMouseMove(e, true)}
                  style={{ touchAction: 'none' }}
                >
                  {(() => {
                    const visualWidth = 90;
                    const leftX = 110 - visualWidth / 2;
                    const rightX = 110 + visualWidth / 2;

                    const activeBotK = activeBottomHeadDepth;
                    const activeTopK = activeTopHeadDepth;

                    // Compute dynamic proportions on screen
                    // Total high represented: maxDipHeight
                    // We allocate:
                    // Height is 160 pixels inside.
                    const frameH = 150;
                    const topYLim = 90 - frameH / 2 + 10;
                    const botYLim = 90 + frameH / 2 + 10;

                    const totalHeightVal = maxDipHeight || 1;
                    const botKRatio = activeBotK / totalHeightVal;
                    const topKRatio = activeTopK / totalHeightVal;
                    const barrelRatio = barrelLength / totalHeightVal;

                    const visualBotK = frameH * botKRatio;
                    const visualTopK = frameH * topKRatio;
                    const visualBarrelH = frameH * barrelRatio;

                    const barrelBotY = botYLim - visualBotK;
                    const barrelTopY = barrelBotY - visualBarrelH;

                    const liqY = botYLim - (frameH * fillPct) / 100;

                    // Compose path for the dynamic vertical tank
                    let tankPath = `M ${leftX} ${barrelTopY} L ${rightX} ${barrelTopY}`;
                    
                    // Top head joining
                    if (activeTopHeadDepth > 0) {
                      // Curved top head
                      tankPath += ` A ${visualWidth/2} ${visualTopK} 0 0 1 ${leftX} ${barrelTopY}`;
                    } else {
                      // Flat top head
                      tankPath += ` L ${leftX} ${barrelTopY}`;
                    }
                    
                    tankPath += ` L ${leftX} ${barrelBotY}`;

                    // Bottom head joining
                    if (activeBottomHeadDepth > 0) {
                      // Curved bottom head
                      tankPath += ` A ${visualWidth/2} ${visualBotK} 0 0 1 ${rightX} ${barrelBotY}`;
                    } else {
                      // Flat bottom
                      tankPath += ` L ${rightX} ${barrelBotY}`;
                    }

                    // Complete straight lines
                    tankPath += ` L ${rightX} ${barrelTopY} Z`;

                    return (
                      <g>
                        {/* Shadow underneath */}
                        <ellipse cx="110" cy={botYLim + 6} rx={visualWidth/2 + 5} ry="4" fill="#cbd5e1" opacity="0.6" />

                        {/* Main Tank outer wall */}
                        <path d={tankPath} fill="#ffffff" stroke="#64748b" strokeWidth="2.5" />

                        {/* Reference tangent-to-tangent dotted grid lines */}
                        {activeBottomHeadDepth > 0 && (
                          <line x1={leftX} y1={barrelBotY} x2={rightX} y2={barrelBotY} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3,3" />
                        )}
                        {activeTopHeadDepth > 0 && (
                          <line x1={leftX} y1={barrelTopY} x2={rightX} y2={barrelTopY} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3,3" />
                        )}

                        {/* Liquid fill content (clipped) */}
                        {fillPct > 0 && (
                          <g>
                            <clipPath id="vert-clip">
                              <path d={tankPath} />
                            </clipPath>
                            <rect
                              x={leftX - 10}
                              y={liqY}
                              width={visualWidth + 20}
                              height={botYLim + 30 - liqY}
                              fill={liquidColor}
                              stroke={liquidBorderColor}
                              strokeWidth="1.5"
                              clipPath="url(#vert-clip)"
                            />
                          </g>
                        )}

                        {/* Floating water line */}
                        {fillPct > 0 && fillPct < 100 && (
                          <line x1={leftX} y1={liqY} x2={rightX} y2={liqY} stroke={liquidBorderColor} strokeWidth="2" name="liquid-surface-line" />
                        )}

                        {/* Height dimensions overlays */}
                        <line x1="35" y1={botYLim} x2="35" y2={topYLim} stroke="#94a3b8" strokeWidth="1" />
                        <line x1="30" y1={botYLim} x2="40" y2={botYLim} stroke="#94a3b8" strokeWidth="1" />
                        <line x1="30" y1={topYLim} x2="40" y2={topYLim} stroke="#94a3b8" strokeWidth="1" />
                        <text x="25" y="90" textAnchor="middle" className="text-[10px] font-mono fill-slate-500 origin-center rotate-270" style={{ transform: 'rotate(-90deg)', transformOrigin: '25px 90px' }}>
                          H = {maxDipHeight.toFixed(0)}mm
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>
          )}

          {/* Quick interactive gauge slide bar at bottom */}
          <div className="w-full mt-5 px-3">
            <div className="flex justify-between items-center text-[11px] font-semibold text-slate-500 mb-1.5 font-mono">
              <span>0 mm (Empty)</span>
              <span>CALIBRATOR GAUGE SLIDER</span>
              <span>{maxDipHeight.toFixed(0)} mm (Full)</span>
            </div>
            <input
              type="range"
              min="0"
              max={maxDipHeight}
              step="1"
              value={currentHeightMm}
              onChange={(e) => onHeightChange(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600 focus:outline-none"
              id="tank-fluid-range-slider"
            />
          </div>
        </div>

        {/* Live Metrology Calibration Dashboard Column */}
        <div className="md:col-span-5 flex flex-col justify-between" id="tank-metrology-details">
          
          <div className="space-y-4">
            
            {/* Volume Indicators */}
            <div className="bg-gradient-to-br from-cyan-900 to-slate-900 text-white rounded-xl p-5 shadow-inner">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 font-mono">Current Measured Volume</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl md:text-4xl font-extrabold font-mono text-cyan-200 tracking-tight" id="live-vol-liters-val">
                  {currentVolLiters.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                </span>
                <span className="text-base font-semibold text-cyan-400 font-sans">Liters</span>
              </div>
              
              <div className="mt-2.5 pt-2.5 border-t border-cyan-800/40 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[9px] text-cyan-300 uppercase font-mono block">U.S. Gallons</span>
                  <span className="text-sm font-bold font-mono text-cyan-100" id="live-vol-gallons-val">
                    {currentVolGallons.toLocaleString(undefined, { maximumFractionDigits: 1 })} gal
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-cyan-300 uppercase font-mono block">Fill Percentage</span>
                  <span className="text-sm font-bold font-mono text-cyan-50" id="live-fill-percent-val">
                    {percentFull.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Geometry stats breakdown */}
            <div className="border border-slate-150 rounded-xl p-4 bg-white space-y-3 shadow-2xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide font-mono flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                <Info className="w-4 h-4 text-slate-400" />
                Physical Shell Calibrations
              </span>
              
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">EXTERIOR DIA:</span>
                  <span className="font-semibold text-slate-700">{externalDiameter.toFixed(1)} mm</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">INTERNAL DIA:</span>
                  <span className="font-semibold text-slate-700">{internalDiameter.toFixed(1)} mm</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">SHELL WALL:</span>
                  <span className="font-semibold text-slate-700">{shellThickness.toFixed(1)} mm</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">TANGENT BARREL L:</span>
                  <span className="font-semibold text-slate-700">{barrelLength.toFixed(1)} mm</span>
                </div>
                {headDepth > 0 && (
                  <div>
                    <span className="text-slate-400 block text-[10px]">HEAD DISH K:</span>
                    <span className="font-semibold text-slate-700">{headDepth.toFixed(1)} mm</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 block text-[10px]">MAX DIP HEIGHT:</span>
                  <span className="font-semibold text-cyan-700 font-bold">{maxDipHeight.toFixed(0)} mm</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-100">
                  <span className="text-slate-400 block text-[10px]">TOTAL TANK CAPACITY:</span>
                  <span className="text-sm font-bold text-slate-800">{totalVolLiters.toLocaleString(undefined, { maximumFractionDigits: 1 })} L</span>
                </div>
              </div>
            </div>

          </div>

          {/* Quick-enter dip tool */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-2">
              Precise Level Entry
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  min="0"
                  max={maxDipHeight}
                  value={currentHeightMm}
                  onChange={(e) => onHeightChange(Math.max(0, Math.min(maxDipHeight, Number(e.target.value))))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 pr-12"
                  id="tank-manual-height-input"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400 text-xs font-mono">
                  mm
                </div>
              </div>
              <button
                onClick={() => onHeightChange(Number((maxDipHeight / 2).toFixed(1)))}
                className="px-3 py-2 text-xs border border-slate-200 hover:border-slate-300 text-slate-600 rounded-lg font-medium transition bg-slate-50 flex items-center gap-1.5"
                title="Set to half full"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                50%
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
