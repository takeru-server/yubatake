// 射的の店の並び（1階 繕、2階 そばきち・SORAN・まんだら堂・ともえやの階段口）。Blender で作った形（tools/make_shateki.py → assets/shateki/）を、御座之湯と同じ読み方で描く。?shateki=old で前の形（town.js・komono.js・omise.js の teki）に戻る
import { yomu } from './goza.js';
export { SHATEKI } from './sanpo.js';
export const buildShateki = o => yomu({ ...o, na: 'shateki' });
