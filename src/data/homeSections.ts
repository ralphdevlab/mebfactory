// Config for the homepage's horizontal-scroll category pills (directly below
// the hero). Client feedback (2026-10-14): drop the regular taxonomy pills
// (New In/Woman/Man/Tops/Bottoms/Outerwear/Sale) and show only the college
// capsule collections, each a school-color circle (no logos/branding)
// linking into /shop?collection=<tag>. The circle is split diagonally into
// the school's two colors so schools with similar primaries (UF, Miami,
// FAMU are all orange) stay easy to tell apart.
export interface CategoryPill {
  label: string
  // Full name for screen readers and the hover tooltip.
  name: string
  color: string
  secondaryColor: string
  // Lowercase collection slug - matches SchoolContext's selectedSchool and
  // the school.collection values in src/data/schools.ts.
  collection: string
}

export const CATEGORY_PILLS: CategoryPill[] = [
  { label: 'UF', name: 'University of Florida', color: '#FA4616', secondaryColor: '#0021A5', collection: 'uf' },
  { label: 'FSU', name: 'Florida State University', color: '#782F40', secondaryColor: '#CEB888', collection: 'fsu' },
  { label: 'UCF', name: 'University of Central Florida', color: '#000000', secondaryColor: '#BA9B37', collection: 'ucf' },
  { label: 'USF', name: 'University of South Florida', color: '#006747', secondaryColor: '#CFC493', collection: 'usf' },
  { label: 'FAU', name: 'Florida Atlantic University', color: '#002857', secondaryColor: '#CC0000', collection: 'fau' },
  { label: 'Miami', name: 'University of Miami', color: '#F47321', secondaryColor: '#005030', collection: 'miami' },
  { label: 'Howard', name: 'Howard University', color: '#003DA5', secondaryColor: '#E51937', collection: 'howard' },
  { label: 'FAMU', name: 'Florida A&M University', color: '#F58426', secondaryColor: '#00843D', collection: 'famu' },
  { label: 'BCU', name: 'Bethune-Cookman University', color: '#862633', secondaryColor: '#F2A900', collection: 'bcu' },
  { label: 'Spelman', name: 'Spelman College', color: '#00205B', secondaryColor: '#6CACE4', collection: 'spelman' },
]
