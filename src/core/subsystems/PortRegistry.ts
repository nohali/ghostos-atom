export interface Port {
  id: string;
  type: 'input' | 'output' | 'duplex';
  handler: (data: any) => Promise<any>;
}

export class PortRegistry {
  private ports: Map<string, Port> = new Map();

  public register(port: Port) {
    this.ports.set(port.id, port);
  }

  public async send(portId: string, data: any): Promise<any> {
    const port = this.ports.get(portId);
    if (!port) throw new Error(`Port ${portId} not found`);
    if (port.type === 'input') throw new Error(`Port ${portId} is input only`);
    return await port.handler(data);
  }

  public async receive(portId: string, data: any): Promise<any> {
    const port = this.ports.get(portId);
    if (!port) throw new Error(`Port ${portId} not found`);
    if (port.type === 'output') throw new Error(`Port ${portId} is output only`);
    return await port.handler(data);
  }

  public getPorts(): Port[] {
    return Array.from(this.ports.values());
  }
}
