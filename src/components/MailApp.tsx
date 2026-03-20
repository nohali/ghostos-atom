import React, { useState, useEffect } from 'react';
import { YamlAppRenderer } from './YamlAppRenderer';

export const MailApp: React.FC = () => {
  const [yamlContent, setYamlContent] = useState<string | null>(null);

  useEffect(() => {
    const mailYaml = `
id: mail-app
label: Mail
category: app
profile: full
layer: L4
traits: [user-facing, communication, local-first]

render:
  surface: desktop
  componentType: YAML

anatomy:
  layout: split-pane
  sizes: [240, auto]

slots:
  sidebar:
    - type: list
      bind: mailboxes
      actions: [create]
  main:
    - type: chat
      bind: messages

children:
  - id: mail-storage
    category: service
    profile: slim
    traits: [local-first]
  - id: mail-ai-assistant
    category: agent
    profile: full
    traits: [llm-routable, writer]

genes:
  sync_interval_ms: { value: 60000, range: [10000, 600000], mutationRate: 0.05 }
  spam_filter_threshold: { value: 0.85, range: [0.5, 0.99], mutationRate: 0.02 }
    `;
    setYamlContent(mailYaml);
  }, []);

  if (!yamlContent) return null;

  return (
    <div className="h-full bg-[var(--background)]">
      <YamlAppRenderer yamlContent={yamlContent} />
    </div>
  );
};
