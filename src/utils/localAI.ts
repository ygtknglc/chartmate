// Optional helper backed by a local Ollama model. Nothing leaves the computer.
export const AI_MODEL = 'qwen3.5:4b';

export interface CardContext {
  title: string;
  category: string;
  parent?: string;
  info: string; // what the user says the card is about
  about?: string; // general facts about the user
}

const DESCRIBE =
  'You write the note of a to-do card, in the first person, as the user. At most 2 short sentences. Use only the given information and do not invent details. Do not mention the card or its title.';
const SUBTASKS =
  'Suggest at most 5 short subtasks for a to-do card. Each is one concrete action in the imperative that directly serves the stated goal. Do not invent tools, people or documents that are not mentioned.';

async function chat(system: string, context: CardContext, language: string, key: string, shape: object) {
  const user = [
    `Card: ${context.title}`,
    `Category: ${context.category}`,
    context.parent && `Part of: ${context.parent}`,
    context.about && `About the user: ${context.about}`,
    `Information: ${context.info}`,
  ]
    .filter(Boolean)
    .join('\n');
  const body = {
    model: AI_MODEL,
    messages: [
      { role: 'system', content: `${system} Answer in correct ${language}.` },
      { role: 'user', content: user },
    ],
    stream: false,
    think: false,
    format: { type: 'object', properties: { [key]: shape }, required: [key] },
    options: { temperature: 0.2, num_ctx: 4096 },
  };

  // The Mac app goes through Swift (Ollama rejects its custom origin); the dev server calls directly.
  const bridge = window.webkit?.messageHandlers?.localAI;
  let content: string;
  if (bridge) {
    content = (await bridge.postMessage(body)) as string;
  } else {
    const response = await fetch('http://127.0.0.1:11434/api/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`Ollama: ${response.status}`);
    content = (await response.json()).message.content;
  }
  return JSON.parse(content)[key];
}

export async function suggestDescription(context: CardContext, language: string): Promise<string> {
  return String(await chat(DESCRIBE, context, language, 'description', { type: 'string' })).trim();
}

export async function suggestSubtasks(context: CardContext, language: string): Promise<string[]> {
  const list = await chat(SUBTASKS, context, language, 'tasks', {
    type: 'array',
    items: { type: 'string' },
    maxItems: 5,
  });
  return (list as unknown[]).map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
}
