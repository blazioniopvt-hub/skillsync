// AI Provider Factory
import { AIProvider, AIProviderConfig, AIProviderType, AIProviderFactory } from './types';
import { OpenAIProvider } from './openai-provider';
import { AnthropicProvider } from './anthropic-provider';
import { LocalProvider } from './local-provider';

export class DefaultAIProviderFactory implements AIProviderFactory {
  create(config: AIProviderConfig): AIProvider {
    switch (config.providerType) {
      case 'openai':
        return new OpenAIProvider(config);
      case 'anthropic':
        return new AnthropicProvider(config);
      case 'local':
        return new LocalProvider(config);
      case 'custom':
        // For custom providers, default to local with custom config
        return new LocalProvider(config);
      default:
        throw new Error(`Unknown AI provider type: ${config.providerType}`);
    }
  }
}

export const aiProviderFactory = new DefaultAIProviderFactory();

// Convenience function to create provider from environment
export function createProviderFromEnv(): AIProvider | null {
  const providerType = process.env.AI_PROVIDER as AIProviderType;
  if (!providerType) {
    return null;
  }

  const config: AIProviderConfig = {
    providerType,
    apiKey: process.env.AI_API_KEY,
    baseUrl: process.env.AI_BASE_URL,
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    maxTokens: parseInt(process.env.AI_MAX_TOKENS || '2048', 10),
    temperature: parseFloat(process.env.AI_TEMPERATURE || '0.1'),
    timeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '30000', 10),
  };

  return aiProviderFactory.create(config);
}