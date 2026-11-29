export interface WaitEntry { attendeeId: string; position: number }

export interface JoinResult {
  ok: boolean;
  queue: WaitEntry[];
  position?: number;
  error?: string;
}

export function joinWaitlist(queue: WaitEntry[], attendeeId: string): JoinResult {
  if (queue.some(e => e.attendeeId === attendeeId)) {
    return { ok: false, queue, error: 'Ya estás en la lista de espera.' };
  }
  const position = queue.length + 1;
  return { ok: true, queue: [...queue, { attendeeId, position }], position };
}

export function promoteNext(queue: WaitEntry[]) {
  const [promoted, ...rest] = queue;
  return {
    promoted,
    queue: rest.map((e, i) => ({ ...e, position: i + 1 })),
  };
}