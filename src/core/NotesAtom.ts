import { GhostAtomImpl } from './GhostAtomImpl';
import { safeToLowerCase, safeIncludes } from '../utils/safeString';

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export class NotesAtom extends GhostAtomImpl {
  private notes: Note[] = [
    { id: '1', title: 'Note de réunion', content: 'Réunion avec Rachid sur Ghost OS v15.', updatedAt: Date.now() },
    { id: '2', title: 'Projet Ghost OS', content: 'Ghost OS n\'est pas une app — c\'est un organisme numérique.', updatedAt: Date.now() },
    { id: '3', title: 'Idées GETLOOD', content: 'Nouveaux concepts pour l\'AI souveraine.', updatedAt: Date.now() }
  ];
  private selectedNoteId: string | null = '1';

  constructor() {
    super({
      id: 'notes-service',
      label: 'Notes Service',
      category: 'service',
      traits: ['local-first', 'data-provider', 'searchable'],
      edges: [],
      level: 'L1',
      layer: 'data',
      profile: 'standard'
    });
    
    this.updateUIState({
      notes: this.notes,
      selectedNoteId: this.selectedNoteId,
      selectedNote: this.notes.find(n => n.id === this.selectedNoteId)
    });
  }

  public selectNote(id: string) {
    this.selectedNoteId = id;
    this.updateUIState({
      selectedNoteId: this.selectedNoteId,
      selectedNote: this.notes.find(n => n.id === this.selectedNoteId)
    });
    this.appendJournal(`Selected note: ${id}`);
  }

  public updateNoteContent(content: string) {
    if (!this.selectedNoteId) return;
    const note = this.notes.find(n => n.id === this.selectedNoteId);
    if (note) {
      note.content = content;
      note.updatedAt = Date.now();
      this.updateUIState({
        notes: [...this.notes],
        selectedNote: { ...note }
      });
    }
  }

  public createNote(title: string = 'Nouvelle Note') {
    const newNote: Note = {
      id: Math.random().toString(36).substring(7),
      title,
      content: '',
      updatedAt: Date.now()
    };
    this.notes.unshift(newNote);
    this.selectNote(newNote.id);
    this.appendJournal(`Created new note: ${newNote.id} with title: ${title}`);
    return newNote;
  }

  public createOrUpdateNoteByTitle(title: string) {
    const existing = this.notes.find(n => n.title.toLowerCase() === title.toLowerCase());
    if (existing) {
      this.selectNote(existing.id);
      this.appendJournal(`Selected existing note by title: ${title}`);
      return existing;
    } else {
      return this.createNote(title);
    }
  }

  public deleteNote(id: string) {
    this.notes = this.notes.filter(n => n.id !== id);
    if (this.selectedNoteId === id) {
      this.selectNote(this.notes[0]?.id || null);
    } else {
      this.updateUIState({ notes: [...this.notes] });
    }
    this.appendJournal(`Deleted note: ${id}`);
  }

  public async search(query: string) {
    const q = safeToLowerCase(query);
    const results = this.notes
      .filter(n => safeIncludes(safeToLowerCase(n.title), q) || safeIncludes(safeToLowerCase(n.content), q))
      .map(n => {
        let score = 0;
        if (safeIncludes(safeToLowerCase(n.title), q)) score += 0.8;
        if (safeIncludes(safeToLowerCase(n.content), q)) score += 0.5;
        
        // Excerpt logic
        const content = n.content || '';
        const index = safeToLowerCase(content).indexOf(q);
        let excerpt = '';
        if (index !== -1) {
          const start = Math.max(0, index - 20);
          const end = Math.min(content.length, index + 40);
          excerpt = (start > 0 ? '...' : '') + content.substring(start, end) + (end < content.length ? '...' : '');
        } else {
          excerpt = content.substring(0, 60) + (content.length > 60 ? '...' : '');
        }

        return {
          id: n.id,
          title: n.title || 'Untitled',
          excerpt,
          category: 'note',
          score,
          metadata: { id: n.id }
        };
      });
    return results;
  }
}
