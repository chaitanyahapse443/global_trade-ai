import { UnitDimension } from '@prisma/client';

export const COUNTRIES = [
  { code: 'IN', alpha3Code: 'IND', numericCode: '356', name: 'India', region: 'Asia', subRegion: 'Southern Asia', dialCode: '+91' },
  { code: 'US', alpha3Code: 'USA', numericCode: '840', name: 'United States', region: 'Americas', subRegion: 'Northern America', dialCode: '+1' },
  { code: 'DE', alpha3Code: 'DEU', numericCode: '276', name: 'Germany', region: 'Europe', subRegion: 'Western Europe', dialCode: '+49' },
  { code: 'GB', alpha3Code: 'GBR', numericCode: '826', name: 'United Kingdom', region: 'Europe', subRegion: 'Northern Europe', dialCode: '+44' },
  { code: 'AE', alpha3Code: 'ARE', numericCode: '784', name: 'United Arab Emirates', region: 'Asia', subRegion: 'Western Asia', dialCode: '+971' },
  { code: 'SG', alpha3Code: 'SGP', numericCode: '702', name: 'Singapore', region: 'Asia', subRegion: 'South-Eastern Asia', dialCode: '+65' },
  { code: 'CN', alpha3Code: 'CHN', numericCode: '156', name: 'China', region: 'Asia', subRegion: 'Eastern Asia', dialCode: '+86' },
  { code: 'JP', alpha3Code: 'JPN', numericCode: '392', name: 'Japan', region: 'Asia', subRegion: 'Eastern Asia', dialCode: '+81' },
  { code: 'KR', alpha3Code: 'KOR', numericCode: '410', name: 'South Korea', region: 'Asia', subRegion: 'Eastern Asia', dialCode: '+82' },
  { code: 'NL', alpha3Code: 'NLD', numericCode: '528', name: 'Netherlands', region: 'Europe', subRegion: 'Western Europe', dialCode: '+31' },
  { code: 'FR', alpha3Code: 'FRA', numericCode: '250', name: 'France', region: 'Europe', subRegion: 'Western Europe', dialCode: '+33' },
  { code: 'IT', alpha3Code: 'ITA', numericCode: '380', name: 'Italy', region: 'Europe', subRegion: 'Southern Europe', dialCode: '+39' },
  { code: 'VN', alpha3Code: 'VNM', numericCode: '704', name: 'Vietnam', region: 'Asia', subRegion: 'South-Eastern Asia', dialCode: '+84' },
  { code: 'AU', alpha3Code: 'AUS', numericCode: '036', name: 'Australia', region: 'Oceania', subRegion: 'Australia and New Zealand', dialCode: '+61' },
  { code: 'CA', alpha3Code: 'CAN', numericCode: '124', name: 'Canada', region: 'Americas', subRegion: 'Northern America', dialCode: '+1' },
  { code: 'BR', alpha3Code: 'BRA', numericCode: '076', name: 'Brazil', region: 'Americas', subRegion: 'South America', dialCode: '+55' },
  { code: 'SA', alpha3Code: 'SAU', numericCode: '682', name: 'Saudi Arabia', region: 'Asia', subRegion: 'Western Asia', dialCode: '+966' },
  { code: 'ZA', alpha3Code: 'ZAF', numericCode: '710', name: 'South Africa', region: 'Africa', subRegion: 'Southern Africa', dialCode: '+27' },
] as const;

export const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', minorUnits: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', minorUnits: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', minorUnits: 2 },
  { code: 'GBP', name: 'Pound Sterling', symbol: '£', minorUnits: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', minorUnits: 2 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', minorUnits: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', minorUnits: 0 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', minorUnits: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', minorUnits: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', minorUnits: 2 },
] as const;

export const UNITS_OF_MEASURE: Array<{
  code: string;
  name: string;
  symbol: string;
  dimension: UnitDimension;
}> = [
  { code: 'PCS', name: 'Piece', symbol: 'pcs', dimension: UnitDimension.COUNT },
  { code: 'SET', name: 'Set', symbol: 'set', dimension: UnitDimension.COUNT },
  { code: 'PAIR', name: 'Pair', symbol: 'pr', dimension: UnitDimension.COUNT },
  { code: 'DOZ', name: 'Dozen', symbol: 'doz', dimension: UnitDimension.COUNT },
  { code: 'KG', name: 'Kilogram', symbol: 'kg', dimension: UnitDimension.WEIGHT },
  { code: 'MT', name: 'Metric Ton', symbol: 'MT', dimension: UnitDimension.WEIGHT },
  { code: 'GRM', name: 'Gram', symbol: 'g', dimension: UnitDimension.WEIGHT },
  { code: 'MTR', name: 'Meter', symbol: 'm', dimension: UnitDimension.LENGTH },
  { code: 'YRD', name: 'Yard', symbol: 'yd', dimension: UnitDimension.LENGTH },
  { code: 'SQM', name: 'Square Meter', symbol: 'm²', dimension: UnitDimension.AREA },
  { code: 'LTR', name: 'Liter', symbol: 'L', dimension: UnitDimension.VOLUME },
  { code: 'CBM', name: 'Cubic Meter', symbol: 'm³', dimension: UnitDimension.VOLUME },
  { code: 'BOX', name: 'Box', symbol: 'box', dimension: UnitDimension.PACKAGING },
  { code: 'CTN', name: 'Carton', symbol: 'ctn', dimension: UnitDimension.PACKAGING },
  { code: 'ROLL', name: 'Roll', symbol: 'roll', dimension: UnitDimension.PACKAGING },
  { code: 'PLT', name: 'Pallet', symbol: 'plt', dimension: UnitDimension.PACKAGING },
];
