import { describe, it, expect } from 'vitest';
import { joinWaitlist, promoteNext } from './waitlist';

describe('US-06: lista de espera FIFO', () => {
  it('asigna turnos #1, #2 y rechaza duplicados', () => {
    let r = joinWaitlist([], 'ana');
    expect(r.position).toBe(1);
    r = joinWaitlist(r.queue, 'luis');
    expect(r.position).toBe(2);
    const dup = joinWaitlist(r.queue, 'ana');
    expect(dup.ok).toBe(false);
    expect(dup.queue).toHaveLength(2);
  });
});

describe('US-07: promoción', () => {
  it('promueve al primero y renumera la cola', () => {
    let q = joinWaitlist([], 'ana').queue;
    q = joinWaitlist(q, 'luis').queue;
    const { promoted, queue } = promoteNext(q);
    expect(promoted?.attendeeId).toBe('ana');
    expect(queue).toEqual([{ attendeeId: 'luis', position: 1 }]);
  });
});