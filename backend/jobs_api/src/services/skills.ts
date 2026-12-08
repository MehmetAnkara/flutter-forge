import { extractText, getDocumentProxy } from 'unpdf';
import { normalizeKeywords } from './matcher';

/**
 * CV → skills. A fixed tech dictionary, no AI: predictable, free and explainable.
 * The PDF is parsed in memory and dropped; only the matched skill names are stored.
 */

export const SKILL_DICTIONARY: readonly string[] = [
  // mobile
  'flutter', 'dart', 'riverpod', 'bloc', 'getx', 'provider', 'android', 'ios', 'kotlin', 'swift',
  'swiftui', 'jetpack compose', 'objective-c', 'react native', 'xamarin', 'ionic', 'expo',
  // web frontend
  'javascript', 'typescript', 'react', 'next.js', 'vue', 'nuxt', 'angular', 'svelte', 'html', 'css',
  'tailwind', 'redux', 'webpack', 'vite',
  // backend
  'node.js', 'express', 'nestjs', 'python', 'django', 'flask', 'fastapi', 'java', 'spring',
  'spring boot', 'c#', '.net', 'asp.net', 'go', 'golang', 'rust', 'php', 'laravel', 'symfony',
  'ruby', 'rails', 'scala', 'elixir', 'c++', 'graphql', 'grpc', 'rest', 'microservices',
  // data
  'sql', 'postgresql', 'mysql', 'sqlite', 'mongodb', 'redis', 'elasticsearch', 'kafka', 'rabbitmq',
  'firebase', 'firestore', 'supabase', 'dynamodb', 'bigquery', 'snowflake', 'spark', 'airflow',
  'pandas', 'machine learning', 'pytorch', 'tensorflow', 'llm', 'data engineering',
  // cloud & devops
  'aws', 'gcp', 'azure', 'cloudflare', 'docker', 'kubernetes', 'terraform', 'ansible', 'linux',
  'ci/cd', 'github actions', 'gitlab', 'jenkins', 'fastlane', 'codemagic', 'serverless',
  // practices & roles
  'clean architecture', 'tdd', 'unit testing', 'agile', 'scrum', 'devops', 'sre', 'security',
  'qa', 'ui/ux', 'figma', 'product manager', 'frontend', 'backend', 'full stack', 'mobile',
  'blockchain', 'web3', 'solidity',
];

/** Finds dictionary skills in free text (CV text, or anything the user pastes). */
export function extractSkills(text: string): string[] {
  const haystack = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `;
  const found = SKILL_DICTIONARY.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(haystack);
  });
  return normalizeKeywords(found);
}

export const MAX_CV_BYTES = 2 * 1024 * 1024; // 2 MB is plenty for a text CV

export async function extractSkillsFromPdf(bytes: Uint8Array): Promise<string[]> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return extractSkills(text);
}
