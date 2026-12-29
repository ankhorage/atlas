import type { ILanguage } from '@/i18n/i18n';

const en: ILanguage = {
  // Navigation
  'nav.packages': 'Packages',
  'nav.sequence': 'Sequence',

  // Settings
  'settings.dependency': 'Runtime dependencies',
  'settings.devDependency': 'Dev dependencies',
  'settings.export': 'Export',
  'settings.filter': 'Filter',
  'settings.layout': 'Layout',
  'settings.layoutSpacing': 'Layout Spacing',
  'settings.optionalDependency': 'Optional dependencies',
  'settings.packagePrefix': 'Package prefix',
  'settings.peerDependency': 'Peer dependencies',
  'settings.rules': 'Rules',
  'settings.showCompoundNodes': 'Show Compound Nodes',
  'settings.showVendorPackages': 'Show Vendor',
  'settings.subPackageDepth': 'Subpackage depth',
  'settings.title': 'Settings',
  'settings.tree': 'Tree',
  'sidebar.tools': 'Sidebar tools',

  // Audit
  'audit.closeInspector': 'Close cycle inspector',
  'audit.crossProjectCycles': 'Cross-Project Cycles',
  'audit.cycle': 'Cycle',
  'audit.cyclePath': 'Cycle path',
  'audit.cycles': 'cycles',
  'audit.dependencyEdges': 'dependency edges',
  'audit.dependencyEvidence': 'Dependency evidence',
  'audit.findings': 'findings',
  'audit.hiddenCycleEvidence': 'Some cycle evidence is hidden by active filters.',
  'audit.imports': 'imports',
  'audit.loadError': 'Unable to load audit details.',
  'audit.loading': 'Loading audit…',
  'audit.noEvidence': 'No source/import evidence available.',
  'audit.noRules': 'No audit rules are enabled.',
  'audit.packages': 'packages',
  'audit.revealCycleEvidence': 'Reveal complete cycle',
  'audit.rule.cyclicDependencies': 'Cyclic Dependencies',
  'audit.rules': 'Audit rules',

  // Layouts
  breadthfirst: 'Breadthfirst',
  circle: 'Circle',
  concentric: 'Concentric',
  elk: 'Elk: Layered',
  grid: 'Grid',
};

export default en;
