import React, { useState, useEffect } from 'react';
import { YamlAppRenderer } from './YamlAppRenderer';

export const NotesApp: React.FC = () => {
  const [yamlContent, setYamlContent] = useState<string | null>(null);

  useEffect(() => {
    // In a real system, this would be fetched from the GhostAtomRegistry or VFS
    const notesYaml = `
id: notes-app
label: Notes
category: app
profile: full
layer: L4
traits: [user-facing, text-editor, local-first]

render:
  surface: desktop
  componentType: YAML

anatomy:
  layout: split-pane
  sizes: [240, auto]

slots:
  sidebar:
    - type: list
      bind: notes
      actions: [create, delete, rename]
  main:
    - type: rich-text-editor
      bind: selectedNote.content
      toolbar: [bold, italic, heading, code, ai-assist]

children:
  - id: notes-storage
    category: service
    profile: slim
    traits: [local-first]
  - id: notes-ai
    category: agent
    profile: full
    traits: [llm-routable, summarizer]

genes:
  auto_save_interval_ms: { value: 3000, range: [1000, 30000], mutationRate: 0.03 }
  font_size_scale: { value: 1.0, range: [0.85, 1.3], mutationRate: 0.02, isVisual: true }
    `;
    setYamlContent(notesYaml);
  }, []);

  if (!yamlContent) return null;

  return (
    <div className="h-full bg-[var(--background)]">
      <YamlAppRenderer yamlContent={yamlContent} />
    </div>
  );
};
