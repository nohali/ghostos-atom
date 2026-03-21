import { GhostAtomImpl } from './GhostAtomImpl';

export interface TrashItem {
  id: string;
  name: string;
  type: 'file' | 'folder' | 'app';
  size: string;
  deletedAt: Date;
  originalPath?: string;
}

export class TrashAtom extends GhostAtomImpl {
  private static instance: TrashAtom;
  private items: TrashItem[] = [
    { id: '1', name: 'Ancien_Rapport.pdf', type: 'file', size: '2.4 MB', deletedAt: new Date(Date.now() - 86400000 * 2) },
    { id: '2', name: 'Projet_Abandonné', type: 'folder', size: '--', deletedAt: new Date(Date.now() - 86400000 * 5) },
    { id: '3', name: 'Brouillon_Email.txt', type: 'file', size: '12 KB', deletedAt: new Date(Date.now() - 3600000 * 4) },
  ];

  private constructor() {
    super({
      id: 'trash-service',
      label: 'Trash Service',
      category: 'service',
      traits: ['user-facing', 'file-system', 'local-first'],
      edges: [],
      level: 'L1',
      layer: 'data',
      profile: 'standard'
    });
    this.updateUIState({ items: this.items });
  }

  public static getInstance(): TrashAtom {
    if (!TrashAtom.instance) {
      TrashAtom.instance = new TrashAtom();
    }
    return TrashAtom.instance;
  }

  public getItems(): TrashItem[] {
    return [...this.items];
  }

  public addItem(item: Omit<TrashItem, 'id' | 'deletedAt'>) {
    const newItem: TrashItem = {
      ...item,
      id: Math.random().toString(36).substring(2, 9),
      deletedAt: new Date(),
    };
    this.items.push(newItem);
    this.updateUIState({ items: this.items });
  }

  public restoreItem(id: string) {
    this.items = this.items.filter(item => item.id !== id);
    this.updateUIState({ items: this.items });
  }

  public emptyTrash() {
    this.items = [];
    this.updateUIState({ items: this.items });
  }
}
