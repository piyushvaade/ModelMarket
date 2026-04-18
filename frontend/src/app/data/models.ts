export interface Model {
  id: string;
  name: string;
  description: string;
  category: string;
  author: string;
  authorAddress: string;
  pricePerUse: number;
  rating: number;
  usageCount: number;
  featured: boolean;
  tags: string[];
  examples: Array<{
    input: string;
    output: string;
  }>;
}

export const MODELS: Model[] = [
  {
    id: "1",
    name: "Lumina Vision-X",
    description: "Advanced multimodal AI for image understanding and generation. Trained on 10B+ parameters with state-of-the-art vision capabilities.",
    category: "Multimodal",
    author: "AI Systems Lab",
    authorAddress: "0x8f3c...a21d",
    pricePerUse: 0.05,
    rating: 4.9,
    usageCount: 5204,
    featured: true,
    tags: ["Vision", "Generation", "Multimodal"],
    examples: [
      { input: "Analyze the architectural style of this building", output: "Modern brutalist architecture featuring exposed concrete, geometric forms..." },
      { input: "Generate a futuristic cityscape", output: "[Image generated with neon aesthetics and vertical architecture]" },
    ],
  },
  {
    id: "2",
    name: "SynthText-4 Delta",
    description: "Next-generation language model specialized in code generation, technical writing, and natural language processing across 50+ languages.",
    category: "NLP",
    author: "DeepMind Collective",
    authorAddress: "0x4b2a...7c9e",
    pricePerUse: 0.03,
    rating: 4.7,
    usageCount: 4120,
    featured: true,
    tags: ["NLP", "Code", "Generation"],
    examples: [
      { input: "Write a React component for authentication", output: "function AuthForm({ onSubmit }) {\n  const [email, setEmail] = useState('')..." },
    ],
  },
  {
    id: "3",
    name: "AudioGen Pro",
    description: "High-fidelity speech synthesis and audio generation. Create realistic voices, sound effects, and music with 48kHz output quality.",
    category: "Audio",
    author: "SoundLab AI",
    authorAddress: "0x9e7f...3b1c",
    pricePerUse: 0.02,
    rating: 5.0,
    usageCount: 2126,
    featured: true,
    tags: ["Audio", "Voice", "Music"],
    examples: [
      { input: "Generate a calm piano melody", output: "[Audio file: ambient_piano_120bpm.mp3]" },
    ],
  },
  {
    id: "4",
    name: "Gamma 7B Optimized",
    description: "Compact yet powerful 7B parameter model optimized for edge deployment. Perfect balance of performance and efficiency.",
    category: "Code",
    author: "EdgeAI Foundation",
    authorAddress: "0x5d4c...8f2a",
    pricePerUse: 0.01,
    rating: 4.8,
    usageCount: 8934,
    featured: false,
    tags: ["Efficient", "Edge", "Lightweight"],
    examples: [
      { input: "Optimize this SQL query", output: "SELECT u.id, u.name FROM users u WHERE u.active = true LIMIT 100" },
    ],
  },
  {
    id: "5",
    name: "Matrix 3B Instruct",
    description: "Instruction-tuned model with exceptional following capabilities. Ideal for task completion, Q&A, and structured outputs.",
    category: "NLP",
    author: "Anthropic Labs",
    authorAddress: "0x2a9b...4e6d",
    pricePerUse: 0.015,
    rating: 4.6,
    usageCount: 6543,
    featured: false,
    tags: ["Instruction", "Q&A", "Tasks"],
    examples: [
      { input: "Create a JSON schema for a user profile", output: "{\n  \"type\": \"object\",\n  \"properties\": {\n    \"name\": { \"type\": \"string\" }..." },
    ],
  },
  {
    id: "6",
    name: "Llama 3.3B Instruct",
    description: "Meta's latest compact model with instruction-following capabilities. Open weights, high performance on reasoning tasks.",
    category: "NLP",
    author: "Meta Research",
    authorAddress: "0x7c3d...9a5f",
    pricePerUse: 0.008,
    rating: 4.5,
    usageCount: 12450,
    featured: false,
    tags: ["Open Source", "Reasoning", "Instruction"],
    examples: [
      { input: "Explain quantum entanglement simply", output: "When two particles become entangled, measuring one instantly affects the other..." },
    ],
  },
];

export const CATEGORIES = [
  "Multimodal",
  "NLP",
  "Audio",
  "Code",
  "Image",
  "General",
];
