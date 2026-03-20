import { Gene } from '../../types/atom';

export class LiveGenome {
  public genes: Record<string, Gene> = {};
  public fitness: number = 0.5;
  private fitnessDecay: number = 0.9;
  private mutationCooldown: number = 5; // cycles
  private currentCooldown: number = 0;

  constructor(initialGenes: Record<string, Gene> = {}) {
    this.genes = initialGenes;
  }

  public setFitness(score: number) {
    this.fitness = this.fitness * this.fitnessDecay + score * (1 - this.fitnessDecay);
  }

  public mutate() {
    if (this.currentCooldown > 0) {
      this.currentCooldown--;
      return;
    }

    const geneIds = Object.keys(this.genes);
    if (geneIds.length === 0) return;

    const randomGeneId = geneIds[Math.floor(Math.random() * geneIds.length)];
    const gene = this.genes[randomGeneId];

    if (typeof gene.value === 'number') {
      const [min, max] = gene.range as [number, number];
      const range = max - min;
      const delta = (Math.random() - 0.5) * range * gene.mutationRate;
      gene.value = Math.max(min, Math.min(max, gene.value + delta));
    } else if (typeof gene.value === 'boolean') {
      if (Math.random() < gene.mutationRate) {
        gene.value = !gene.value;
      }
    }

    this.currentCooldown = this.mutationCooldown;
  }

  public setGene(id: string, value: any) {
    if (this.genes[id]) {
      this.genes[id].value = value;
    }
  }

  public registerGene(id: string, gene: Gene) {
    this.genes[id] = gene;
  }
}
