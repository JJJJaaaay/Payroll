export interface OtRate {
  id?: string;
  dayType: 'regular' | 'restDay' | 'regularHoliday' | 'specialHoliday' | 'doubleHoliday';
  otMultiplier: number;
  nightDiffRate: number;
  nightDiffMultiplier: number;
  status: 'active';
}
