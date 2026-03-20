import { BaseHandler } from './BaseHandler';
import { GhostAtomRegistry } from '../GhostAtomRegistry';
import { NotesAtom } from '../NotesAtom';
import { WindowManager } from '../WindowManager';

export class CreateNoteHandler extends BaseHandler {
  constructor() {
    super('handler:notes:create', 'Create Note Handler', 'notes', 'CREATE_NOTE');
  }

  public async execute(entities: any): Promise<any> {
    const title = entities.title || 'Nouvelle Note';
    const registry = GhostAtomRegistry.getInstance();
    const notesService = registry.tryResolve('notes-service') as NotesAtom;
    
    if (notesService) {
      const note = notesService.createOrUpdateNoteByTitle(title);
      WindowManager.getInstance().openApp('notes-app', 'Notes');
      return { success: true, signals: ['SIG_NOTE_CREATED'], data: { noteId: note.id, title: note.title } };
    }
    return { success: false, error: 'Notes service not found' };
  }
}
