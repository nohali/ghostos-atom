import React, { useState, useEffect } from 'react';
import { YamlAppRenderer } from './YamlAppRenderer';

export const TerminalApp: React.FC = () => {
  const [yamlContent, setYamlContent] = useState<string | null>(null);

  useEffect(() => {
    const terminalYaml = `
id: terminal-app
label: Terminal
category: app
profile: full
layer: L4
traits: [user-facing, developer-tool, local-first]

render:
  surface: desktop
  componentType: YAML

anatomy:
  layout: single-pane

slots:
  main:
    - type: code-editor
      bind: shell.session
      language: shell
      theme: ghost-dark

children:
  - id: terminal-shell-service
    category: service
    profile: standard
    traits: [local-first]

genes:
  history_limit: { value: 1000, range: [100, 10000], mutationRate: 0.01 }
  font_size: { value: 13, range: [10, 18], mutationRate: 0.02, isVisual: true }
    `;
    setYamlContent(terminalYaml);
  }, []);

  if (!yamlContent) return null;

  return (
    <div className="h-full bg-[var(--background)]">
      <YamlAppRenderer yamlContent={yamlContent} />
    </div>
  );
};
