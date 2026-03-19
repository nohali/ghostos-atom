import { GhostAtomImpl } from './GhostAtomImpl';

export interface FileEntry {
  name: string;
  type: 'file' | 'directory';
  size?: string;
  updatedAt: number;
}

export class FinderAtom extends GhostAtomImpl {
  private static instance: FinderAtom;
  private currentPath: string = '/';
  private files: FileEntry[] = [
    { name: 'Documents', type: 'directory', updatedAt: Date.now() },
    { name: 'Images', type: 'directory', updatedAt: Date.now() },
    { name: 'Système', type: 'directory', updatedAt: Date.now() },
    { name: 'readme.txt', type: 'file', size: '1.2 KB', updatedAt: Date.now() },
    { name: 'ghost-os.config', type: 'file', size: '4.5 KB', updatedAt: Date.now() }
  ];

  private constructor() {
    super({
      id: 'finder-service',
      label: 'Finder Service',
      category: 'service',
      traits: ['user-facing', 'file-system', 'local-first'],
      edges: [],
      level: 'L1',
      layer: 'data',
      profile: 'standard'
    });
    
    this.updateUIState({
      path: this.currentPath,
      files: this.files
    });
  }

  public static getInstance(): FinderAtom {
    if (!FinderAtom.instance) {
      FinderAtom.instance = new FinderAtom();
    }
    return FinderAtom.instance;
  }

  public navigate(path: string) {
    this.currentPath = path;
    this.appendJournal(`Navigated to: ${path}`);
    this.updateUIState({ path: this.currentPath });
  }
}
