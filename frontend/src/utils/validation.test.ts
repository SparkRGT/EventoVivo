import { describe, it, expect } from 'vitest';
import { validateSessionUS00 } from './validation';

const base = { name: 'Taller', capacity: 30, location: 'Aula 1',
  date: '2026-12-01', startTime: '09:00', endTime: '10:30' };
    
describe('US-00: fecha', () => {
    
  it('rechaza una sesión sin fecha', () => {
    const r = validateSessionUS00({ ...base, date: '' }, []);
    expect(r.isValid).toBe(false);
    expect(r.errors.date).toBeDefined();
  });
});