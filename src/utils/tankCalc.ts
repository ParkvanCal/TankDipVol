/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HeadType = 'flat' | 'semi-elliptical' | 'torispherical' | 'hemispherical' | 'custom';

export interface TankParameters {
  orientation: 'horizontal' | 'vertical';
  diameterType: 'diameter' | 'circumference';
  dimensionValue: number; // in mm (either diameter or circumference)
  shellThickness: number; // in mm
  barrelLength: number; // in mm (straight section, tangent-to-tangent)
  headType: HeadType;
  customHeadDepth: number; // in mm, used if headType is 'custom'
  hasBottomHead: boolean; // only for vertical
  hasTopHead: boolean; // only for vertical
}

/**
 * Calculates internal dimensions of the tank:
 * - Internal diameter (mm)
 * - Internal radius (mm)
 * - Head depth K per individual dished end (mm)
 * - Target/maximum height (mm)
 * - Total capacity (Liters)
 */
export function resolveTankGeometry(params: TankParameters) {
  const {
    orientation,
    diameterType,
    dimensionValue,
    shellThickness,
    barrelLength,
    headType,
    customHeadDepth,
    hasBottomHead,
    hasTopHead,
  } = params;

  // 1. Calculate External and Internal Diameter
  let externalDiameter = dimensionValue;
  if (diameterType === 'circumference') {
    externalDiameter = dimensionValue / Math.PI;
  }

  const internalDiameter = Math.max(0, externalDiameter - 2 * shellThickness);
  const internalRadius = internalDiameter / 2;

  // 2. Determine dished end depth (K) per head in mm
  let headDepth = 0;
  if (headType === 'flat') {
    headDepth = 0;
  } else if (headType === 'semi-elliptical') {
    // 2:1 Semi-Elliptical head depth standard is 1/4 of internal diameter (R/2)
    headDepth = internalDiameter * 0.25;
  } else if (headType === 'torispherical') {
    // Standard torispherical depth is typically ~10% to 15% of diameter (standard is ~11% to 15%, let's use 12%)
    headDepth = internalDiameter * 0.12;
  } else if (headType === 'hemispherical') {
    // Hemispherical depth equals the internal radius
    headDepth = internalRadius;
  } else if (headType === 'custom') {
    headDepth = customHeadDepth;
  }

  // 3. Determine max dip height (mm)
  let maxDipHeight = 0;
  let activeBottomHeadDepth = 0;
  let activeTopHeadDepth = 0;

  if (orientation === 'horizontal') {
    maxDipHeight = internalDiameter;
    activeBottomHeadDepth = headDepth;
    activeTopHeadDepth = headDepth;
  } else {
    activeBottomHeadDepth = hasBottomHead ? headDepth : 0;
    activeTopHeadDepth = hasTopHead ? headDepth : 0;
    maxDipHeight = activeBottomHeadDepth + barrelLength + activeTopHeadDepth;
  }

  return {
    externalDiameter,
    internalDiameter,
    internalRadius,
    headDepth,
    activeBottomHeadDepth,
    activeTopHeadDepth,
    maxDipHeight,
  };
}

/**
 * Calculates the volume (in Liters) for a given liquid level (height) in mm.
 */
export function calculateVolumeAtHeight(height: number, params: TankParameters): number {
  const geom = resolveTankGeometry(params);
  const { internalRadius, internalDiameter, maxDipHeight } = geom;
  const L = params.barrelLength;

  // Constrain height between 0 and maxDipHeight
  const h = Math.max(0, Math.min(height, maxDipHeight));
  if (h === 0) return 0;

  const R = internalRadius;

  if (params.orientation === 'horizontal') {
    // --- HORIZONTAL CYLINDER VOLUME ---

    // 1. Straight cylinder volume at height h
    let vCyl = 0;
    if (h > 0 && h < internalDiameter && R > 0) {
      const gamma = (R - h) / R;
      const theta = Math.acos(gamma); // angle in radians, 0 to PI
      // Area of circle segment: R^2 * (theta - cos(theta)*sin(theta))
      const segmentArea = R * R * (theta - gamma * Math.sin(theta));
      vCyl = segmentArea * L;
    } else if (h >= internalDiameter) {
      vCyl = Math.PI * R * R * L;
    }

    // 2. Dished ends volume at height h
    // For horizontal dished ends, volume is scaled from spherical cap of height h:
    // V_heads(h) = (K/R) * pi * h^2 * (3R - h) / 3   (combined for BOTH heads)
    let vHeads = 0;
    const K = geom.headDepth;
    if (K > 0 && R > 0) {
      const vSphericalCap = (Math.PI * h * h * (3 * R - h)) / 3;
      vHeads = (K / R) * vSphericalCap;
    }

    // Total in mm^3
    const vTotalMm3 = vCyl + vHeads;
    return vTotalMm3 / 1000000; // Convert to Liters

  } else {
    // --- VERTICAL CYLINDER VOLUME ---
    // The total height is partitioned into:
    // - Bottom dished head (if active) from 0 to K_bot
    // - Straight cylindrical barrel from K_bot to K_bot + L
    // - Top dished head (if active) from K_bot + L to K_bot + L + K_top

    const K_bot = geom.activeBottomHeadDepth;
    const K_top = geom.activeTopHeadDepth;

    let vTotalMm3 = 0;

    // Bottom Head Volume Full
    const vBotFull = K_bot > 0 ? (2 / 3) * Math.PI * R * R * K_bot : 0;
    // Cylindrical Section Volume Full
    const vCylFull = Math.PI * R * R * L;

    if (h <= K_bot) {
      // 1. Inside bottom head only
      if (K_bot > 0) {
        // Ellipsoidal cap of height h
        vTotalMm3 = Math.PI * R * R * ((h * h) / K_bot - (h * h * h) / (3 * K_bot * K_bot));
      } else {
        vTotalMm3 = 0;
      }
    } else if (h <= K_bot + L) {
      // 2. Inside cylindrical straight section
      const hCyl = h - K_bot;
      const vCylPart = Math.PI * R * R * hCyl;
      vTotalMm3 = vBotFull + vCylPart;
    } else {
      // 3. Inside top head
      const hTop = h - (K_bot + L);
      if (K_top > 0) {
        // Top head is upside down. Volume of top head of height hTop = V_head_full - V_empty_top_cap(K_top - hTop)
        const d = K_top - hTop;
        const vEmptyCap = Math.PI * R * R * ((d * d) / K_top - (d * d * d) / (3 * K_top * K_top));
        const vTopPart = (2 / 3) * Math.PI * R * R * K_top - vEmptyCap;
        vTotalMm3 = vBotFull + vCylFull + vTopPart;
      } else {
        vTotalMm3 = vBotFull + vCylFull;
      }
    }

    return vTotalMm3 / 1000000; // Convert to Liters
  }
}

/**
 * Calculates total capacity of the tank in Liters.
 */
export function calculateTotalCapacity(params: TankParameters): number {
  const geom = resolveTankGeometry(params);
  return calculateVolumeAtHeight(geom.maxDipHeight, params);
}

/**
 * Solves for the required dip height (liquid level) in mm that yields a specific target volume in Liters,
 * utilizing high-speed bisection search.
 */
export function solveHeightForVolume(targetVolumeL: number, params: TankParameters): number {
  const geom = resolveTankGeometry(params);
  const maxH = geom.maxDipHeight;
  const maxVol = calculateVolumeAtHeight(maxH, params);

  if (targetVolumeL <= 0) return 0;
  if (targetVolumeL >= maxVol) return maxH;

  let low = 0;
  let high = maxH;
  // 50 iterations give sub-micrometer convergence precision
  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2;
    const vol = calculateVolumeAtHeight(mid, params);
    if (vol < targetVolumeL) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}

/**
 * Generates calibrating steps in 100 liter increments:
 * Returns an array of objects showing the targeted volume, the precise needed dip height in mm, and percentage full.
 */
export function generateVolumeCalibrationChart(params: TankParameters, stepLiters = 100) {
  const geom = resolveTankGeometry(params);
  const totalVol = calculateTotalCapacity(params);
  const chart: { volumeLiters: number; dipHeightMm: number; percentFull: number }[] = [];

  // Start with 0 Liter step
  chart.push({
    volumeLiters: 0,
    dipHeightMm: 0,
    percentFull: 0,
  });

  // Calculate for every stepLiters increment
  let currentVol = stepLiters;
  while (currentVol < totalVol) {
    const h = solveHeightForVolume(currentVol, params);
    chart.push({
      volumeLiters: currentVol,
      dipHeightMm: h,
      percentFull: (currentVol / totalVol) * 100,
    });
    currentVol += stepLiters;
  }

  // Include the final actual full level
  chart.push({
    volumeLiters: totalVol,
    dipHeightMm: geom.maxDipHeight,
    percentFull: 100,
  });

  return chart;
}

/**
 * Generates calibrating steps in mm height increments (e.g. 50mm or 100mm):
 * Returns an array of objects showing the dip height in mm, the volume in Liters, and percentage full.
 */
export function generateHeightCalibrationChart(params: TankParameters, stepMm = 50) {
  const geom = resolveTankGeometry(params);
  const totalVol = calculateTotalCapacity(params);
  const maxH = geom.maxDipHeight;
  const chart: { dipHeightMm: number; volumeLiters: number; percentFull: number }[] = [];

  let currentH = 0;
  while (currentH < maxH) {
    const vol = calculateVolumeAtHeight(currentH, params);
    chart.push({
      dipHeightMm: currentH,
      volumeLiters: vol,
      percentFull: totalVol > 0 ? (vol / totalVol) * 100 : 0,
    });
    currentH += stepMm;
  }

  // Include final actual height
  const finalVol = calculateVolumeAtHeight(maxH, params);
  chart.push({
    dipHeightMm: maxH,
    volumeLiters: finalVol,
    percentFull: 100,
  });

  return chart;
}

/**
 * Exports data to a CSV string.
 */
export function convertToCSV(data: Record<string, string | number>[], headers: string[]): string {
  const keys = Object.keys(data[0] || {});
  const headerLine = headers.join(',');
  
  const rows = (data as any).map((item: any) => {
    return keys.map(key => {
      const val = item[key];
      if (typeof val === 'number') {
        return val.toFixed(2);
      }
      return `"${val}"`;
    }).join(',');
  });

  return [headerLine, ...rows].join('\n');
}
