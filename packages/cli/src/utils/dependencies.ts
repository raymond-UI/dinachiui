export const DEPENDENCY_VERSION_MAP: Record<string, string> = {
  '@base-ui/react': '^1.10.0',
  'lucide-react': '^0.552.0',
  'motion': '^12.23.6',
  'class-variance-authority': '^0.7.1',
  'tailwindcss-animate': '^1.0.7',
  'tw-animate-css': '^1.3.4',
  'clsx': '^2.1.1',
  'tailwind-merge': '^3.5.0',
  '@json-render/core': '^0.14.0',
  '@json-render/react': '^0.14.0',
  'zod': '^4.3.6',
  'react-day-picker': '^9.14.0',
  'date-fns': '^4.4.0',
  '@tanstack/react-table': '^8.21.3',
  '@tanstack/react-virtual': '^3.14.26',
}

export function toInstallSpec(dep: string): string {
  const version = DEPENDENCY_VERSION_MAP[dep]
  return version ? `${dep}@${version}` : dep
}

