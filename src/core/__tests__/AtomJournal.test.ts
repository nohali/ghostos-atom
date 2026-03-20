import { describe, it, expect } from 'vitest';
import { AtomJournal } from '../subsystems/AtomJournal';

describe('AtomJournal', () => {
  it('should append entries', () => {
    const journal = new AtomJournal();
    journal.append('test message');
    const entries = journal.getAll();
    expect(entries).toHaveLength(1);
    expect(entries[0].message).toBe('test message');
    expect(entries[0].timestamp).toBeTypeOf('number');
  });

  it('should respect maxSize and evict oldest entries', () => {
    const journal = new AtomJournal(3);
    journal.append('one');
    journal.append('two');
    journal.append('three');
    journal.append('four');
    const entries = journal.getAll();
    expect(entries).toHaveLength(3);
    expect(entries[0].message).toBe('two');
    expect(entries[2].message).toBe('four');
  });

  it('should return a copy from getAll', () => {
    const journal = new AtomJournal();
    journal.append('entry');
    const a = journal.getAll();
    const b = journal.getAll();
    expect(a).not.toBe(b);
    expect(a).toEqual(b);
  });

  it('should clear all entries', () => {
    const journal = new AtomJournal();
    journal.append('entry');
    journal.clear();
    expect(journal.getAll()).toHaveLength(0);
  });

  it('should use default maxSize of 50', () => {
    const journal = new AtomJournal();
    for (let i = 0; i < 60; i++) {
      journal.append(`entry-${i}`);
    }
    expect(journal.getAll()).toHaveLength(50);
    expect(journal.getAll()[0].message).toBe('entry-10');
  });
});
