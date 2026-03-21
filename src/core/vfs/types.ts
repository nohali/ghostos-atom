export interface VirtualFile {
  name: string;      // Chemin complet (ex: /root/user/notes.json)
  content: string;   // Contenu sérialisé
  type: 'text' | 'code' | 'image' | 'manifest' | 'artifact' | 'json';
  createdAt: number;  // Timestamp création
  updatedAt: number;  // Timestamp dernière modification
  size: number;       // Taille en bytes
  tags?: string[];    // Tags optionnels
}
