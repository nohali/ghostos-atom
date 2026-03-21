import { GhostAtomImpl } from './GhostAtomImpl';
import { GhostAtomRegistry } from './GhostAtomRegistry';
import { SearchResult } from '../types/atom';
import { safeToLowerCase, safeIncludes } from '../utils/safeString';

export class SearchService extends GhostAtomImpl {
  private static instance: SearchService;
  private registry: GhostAtomRegistry;

  private constructor() {
    super({
      id: 'search-service',
      label: 'Search Service',
      category: 'service',
      traits: ['boot-critical', 'data-provider'],
      edges: [],
      level: 'L1',
      layer: 'data',
      profile: 'standard'
    });
    this.registry = GhostAtomRegistry.getInstance();
  }

  public static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  public getHistory(): string[] {
    return this.metadata?.history || [];
  }

  public addToHistory(query: string) {
    if (!query || query.trim().length < 2) return;
    
    const history = this.getHistory();
    const newHistory = [
      query,
      ...history.filter(q => q !== query)
    ].slice(0, 10);

    this.metadata = { ...this.metadata, history: newHistory };
    this.notify();
  }

  public clearHistory() {
    this.metadata = { ...this.metadata, history: [] };
    this.notify();
  }

  public async globalSearch(query: string): Promise<SearchResult[]> {
    if (!query || query.length < 2) return [];

    this.appendJournal(`Global search requested: "${query}"`);
    const searchableAtoms = this.registry.resolveByTrait('searchable');
    this.appendJournal(`Found ${searchableAtoms.length} searchable atoms.`);

    const allResults: SearchResult[] = [];

    // Add some system-level mock results for "Global Search" feel
    const systemResults: SearchResult[] = [
      { id: 'sys:settings', title: 'Réglages Système', excerpt: 'Modifier les préférences du système, apparence et réseau.', category: 'System', score: 0.9, metadata: { icon: 'Settings' } },
      { id: 'sys:notes', title: 'Nouvelle Note', excerpt: 'Créer un nouveau bloc-notes', category: 'Actions', score: 0.85, metadata: { icon: 'FileText' } },
      { id: 'sys:mail', title: 'Lire mes Emails', excerpt: 'Consulter vos derniers messages', category: 'Actions', score: 0.8, metadata: { icon: 'Mail' } },
      { id: 'sys:roadmap', title: 'Roadmap Ghost OS', excerpt: 'Découvrez les prochaines étapes de l\'évolution atomique.', category: 'System', score: 0.75, metadata: { icon: 'Milestone' } },
      { id: 'sys:display', title: 'Affichage & Luminosité', excerpt: 'Ajuster la luminosité de l\'écran et le mode sombre.', category: 'System', score: 0.7, metadata: { icon: 'Sun' } },
      { id: 'sys:network', title: 'Réseau & Wi-Fi', excerpt: 'Gérer les connexions sans fil et les paramètres IP.', category: 'System', score: 0.6, metadata: { icon: 'Wifi' } },
      { id: 'sys:focus', title: 'Mode Focus', excerpt: 'Activer le mode concentration pour filtrer les notifications.', category: 'System', score: 0.55, metadata: { icon: 'Moon' } },
      { id: 'sys:clipboard', title: 'Presse-papier', excerpt: 'Voir l\'historique de vos copies récentes.', category: 'System', score: 0.5, metadata: { icon: 'Sliders' } },
      { id: 'sys:purge', title: 'Optimisation Reflex (Purge)', excerpt: 'Nettoyer les atomes éphémères pour stabiliser le système.', category: 'System', score: 0.45, metadata: { icon: 'Activity' } },
      { id: 'sys:clear-history', title: 'Effacer l\'historique', excerpt: 'Supprimer toutes vos recherches récentes.', category: 'Actions', score: 0.4, metadata: { icon: 'Trash2' } },
    ].filter(r => safeIncludes(safeToLowerCase(r.title), safeToLowerCase(query)) || safeIncludes(safeToLowerCase(r.excerpt), safeToLowerCase(query)));

    allResults.push(...systemResults);

    const searchPromises = searchableAtoms.map(async (atom) => {
      if (atom.search) {
        try {
          const results = await atom.search(query);
          allResults.push(...results);
        } catch (e) {
          this.appendJournal(`Error searching atom ${atom.id}: ${e}`);
        }
      }
    });

    await Promise.all(searchPromises);

    // Sort by score
    const sortedResults = allResults.sort((a, b) => b.score - a.score);
    this.appendJournal(`Search completed. Found ${sortedResults.length} results.`);
    
    return sortedResults;
  }
}
